import os
import requests
from bs4 import BeautifulSoup
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="Resume Tailorer Agent")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request Models
class ExtractRequest(BaseModel):
    url: str

class TailorRequest(BaseModel):
    base_resume: str
    job_description: str
    provider: Optional[str] = "gemini" # "gemini" or "nvidia"
    gemini_key: Optional[str] = None
    gemini_model: Optional[str] = "gemini-3.1-flash-lite"
    nvidia_key: Optional[str] = None
    nvidia_model: Optional[str] = "meta/llama-3.1-70b-instruct"
    instructions: Optional[str] = ""

class SaveRequest(BaseModel):
    filename: str
    content: str

# Endpoints
@app.post("/api/extract-jd")
def extract_jd(req: ExtractRequest):
    try:
        headers = {
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
        res = requests.get(req.url, headers=headers, timeout=15)
        res.raise_for_status()
        
        soup = BeautifulSoup(res.text, "html.parser")
        
        # Strip script and style elements
        for script in soup(["script", "style", "nav", "footer", "header"]):
            script.decompose()
            
        # Get text
        text = soup.get_text(separator="\n")
        
        # Break into lines and remove leading and trailing space on each
        lines = (line.strip() for line in text.splitlines())
        # Break multi-headlines into a line each
        chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
        # Drop blank lines
        cleaned_text = "\n".join(chunk for chunk in chunks if chunk)
        
        return {"text": cleaned_text}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to fetch or parse URL: {str(e)}")

@app.post("/api/tailor-resume")
def tailor_resume(req: TailorRequest):
    prompt = f"""
You are an expert technical recruiter and resume writer. Your job is to tailor the candidate's resume to the provided Job Description (JD). 

Ensure that you:
1. Align the resume keywords, skills, and experience with the requirements highlighted in the JD.
2. Maintain honesty: Do not invent credentials, work experience, or certifications that are not present in the original resume. Instead, frame the existing experience to emphasize relevant achievements.
3. Keep the output in standard Markdown format.
4. Follow any additional tailoring instructions provided by the candidate.

Additional Tailoring Instructions:
{req.instructions}

Job Description:
{req.job_description}

Original Resume:
{req.base_resume}

Provide ONLY the tailored resume in Markdown. Do not include introductory text, conversational remarks, or code block wraps (like ```markdown ... ```). Begin directly with the resume content.
"""

    if req.provider == "nvidia":
        nvidia_key = req.nvidia_key or os.getenv("NVIDIA_API_KEY")
        if not nvidia_key:
            raise HTTPException(
                status_code=400,
                detail="NVIDIA API Key is required. Please set NVIDIA_API_KEY environment variable or provide it in settings."
            )
        
        try:
            # NVIDIA OpenAI-Compatible endpoint
            url = "https://integrate.api.nvidia.com/v1/chat/completions"
            headers = {
                "Authorization": f"Bearer {nvidia_key}",
                "Content-Type": "application/json"
            }
            body = {
                "model": req.nvidia_model or "meta/llama-3.1-70b-instruct",
                "messages": [
                    {"role": "user", "content": prompt}
                ],
                "temperature": 0.2,
                "top_p": 0.7,
                "max_tokens": 4096
            }
            
            res = requests.post(url, json=body, headers=headers, timeout=60)
            if not res.ok:
                raise HTTPException(status_code=res.status_code, detail=f"NVIDIA API Error: {res.text}")
                
            data = res.json()
            text = data["choices"][0]["message"]["content"]
            
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"NVIDIA LLM generation failed: {str(e)}")
            
    else: # Default is Gemini
        gemini_key = req.gemini_key or os.getenv("GEMINI_API_KEY")
        if not gemini_key:
            raise HTTPException(
                status_code=400, 
                detail="Gemini API Key is required. Please set GEMINI_API_KEY environment variable or provide it in settings."
            )
        
        try:
            genai.configure(api_key=gemini_key)
            model = genai.GenerativeModel(req.gemini_model or "gemini-3.1-flash-lite")
            response = model.generate_content(prompt)
            text = response.text
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Gemini LLM generation failed: {str(e)}")

    # Clean code blocks wrappers
    if text.startswith("```markdown"):
        text = text[11:]
    if text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]
        
    return {"tailored_resume": text.strip()}

@app.post("/api/save-resume")
def save_resume(req: SaveRequest):
    try:
        # Create output directory if not exists
        output_dir = os.path.join(os.getcwd(), "saved_resumes")
        os.makedirs(output_dir, exist_ok=True)
        
        # Ensure filename ends with .md
        filename = req.filename
        if not filename.endswith(".md") and not filename.endswith(".txt"):
            filename += ".md"
            
        # Clean path to prevent path traversal
        filename = os.path.basename(filename)
        file_path = os.path.join(output_dir, filename)
        
        with open(file_path, "w", encoding="utf-8") as f:
            f.write(req.content)
            
        return {"status": "success", "file_path": file_path, "filename": filename}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")

@app.get("/api/saved-resumes")
def list_saved_resumes():
    output_dir = os.path.join(os.getcwd(), "saved_resumes")
    if not os.path.exists(output_dir):
        return {"resumes": []}
    try:
        files = [f for f in os.listdir(output_dir) if os.path.isfile(os.path.join(output_dir, f))]
        return {"resumes": files}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read resumes directory: {str(e)}")

# Mount static files (will hold our single page app)
app.mount("/", StaticFiles(directory="app/static", html=True), name="static")
