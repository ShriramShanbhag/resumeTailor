# Resume Tailor Agent 🤖✨

A premium, modern local web application that automatically extracts job descriptions from job posting URLs and tailors your resume to the target job description using AI (Gemini or NVIDIA APIs).

---

## Features
- **JD Scraper**: Enter any job posting URL and click **Extract JD** to fetch and clean the job description text automatically.
- **AI Tailoring**: Frame your achievements to match the job description using either **Gemini** or **NVIDIA** model APIs.
- **Interactive Markdown Editor & Live Preview**: Refine and tweak the AI-tailored resume side-by-side with a live-rendered markdown preview.
- **Local Storage Saves**: Saved resumes are exported directly to your project workspace under `saved_resumes/`.

---

## Getting Started

### 1. Prerequisites
Make sure you have **Python 3.9+** installed on your system.

### 2. Installation
Clone the repository and install the dependencies:

```bash
# 1. Create a virtual environment
python3 -m venv venv

# 2. Activate the virtual environment
# On macOS/Linux:
source venv/bin/activate
# On Windows (cmd):
# venv\Scripts\activate.bat

# 3. Install packages
pip install -r requirements.txt
```

### 3. Run the App
With your virtual environment active, run:
```bash
python -m uvicorn app.main:app --reload --port 8000
```

### 4. Open and Configure
1. Open your browser and go to **[http://localhost:8000](http://localhost:8000)**.
2. Click **Settings ⚙️** in the top right.
3. Select your provider (**Gemini API** or **NVIDIA API**).
4. Enter your API Key and choose your preferred model (e.g. `gemini-1.5-flash`, `meta/llama-3.1-70b-instruct`).
5. Close settings, paste your resume details, extract a job description, and hit **Tailor Resume ✨**!
