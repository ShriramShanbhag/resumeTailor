document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const btnSettings = document.getElementById('btn-settings');
    const settingsModal = document.getElementById('settings-modal');
    const btnCloseSettings = document.getElementById('btn-close-settings');
    const geminiKeyInput = document.getElementById('gemini-key');
    const geminiModelInput = document.getElementById('gemini-model');
    const apiProviderSelect = document.getElementById('api-provider');
    const geminiGroup = document.getElementById('gemini-settings-group');
    const nvidiaGroup = document.getElementById('nvidia-settings-group');
    const nvidiaKeyInput = document.getElementById('nvidia-key');
    const nvidiaModelInput = document.getElementById('nvidia-model');
    const savedResumesList = document.getElementById('saved-resumes-list');
    
    const btnThemeToggle = document.getElementById('btn-theme-toggle');
    const themeIcon = document.getElementById('theme-icon');
    const baseResumeInput = document.getElementById('base-resume');
    const jdUrlInput = document.getElementById('jd-url');
    const btnExtract = document.getElementById('btn-extract');
    const jobDescriptionInput = document.getElementById('job-description');
    const tailorInstructionsInput = document.getElementById('tailor-instructions');
    const btnTailor = document.getElementById('btn-tailor');
    const tailorSpinner = document.getElementById('tailor-spinner');
    
    const btnToggleView = document.getElementById('btn-toggle-view');
    const btnSave = document.getElementById('btn-save');
    const resumePreview = document.getElementById('resume-preview');
    const resumeEditContainer = document.getElementById('resume-edit-container');
    const resumeEditor = document.getElementById('resume-editor');
    
    const toast = document.getElementById('toast');

    let currentMode = 'preview'; // 'preview' or 'edit'
    let tailoredContent = '';

    // Load Theme Preference
    const savedTheme = localStorage.getItem('theme') || 'dark';
    if (savedTheme === 'light') {
        document.documentElement.classList.add('light-theme');
        themeIcon.textContent = '🌙';
        btnThemeToggle.setAttribute('title', 'Switch to Dark Mode');
    } else {
        document.documentElement.classList.remove('light-theme');
        themeIcon.textContent = '☀️';
        btnThemeToggle.setAttribute('title', 'Switch to Light Mode');
    }

    // Toggle Theme
    btnThemeToggle.addEventListener('click', () => {
        const isLight = document.documentElement.classList.toggle('light-theme');
        localStorage.setItem('theme', isLight ? 'light' : 'dark');
        themeIcon.textContent = isLight ? '🌙' : '☀️';
        btnThemeToggle.setAttribute('title', isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode');
    });

    // Load saved settings
    const savedProvider = localStorage.getItem('api_provider') || 'gemini';
    apiProviderSelect.value = savedProvider;
    
    const savedKey = localStorage.getItem('gemini_api_key');
    if (savedKey) {
        geminiKeyInput.value = savedKey;
    }

    const savedGeminiModel = localStorage.getItem('gemini_model');
    if (savedGeminiModel) {
        geminiModelInput.value = savedGeminiModel;
    }

    const savedNvidiaKey = localStorage.getItem('nvidia_api_key');
    if (savedNvidiaKey) {
        nvidiaKeyInput.value = savedNvidiaKey;
    }

    const savedNvidiaModel = localStorage.getItem('nvidia_model');
    if (savedNvidiaModel) {
        nvidiaModelInput.value = savedNvidiaModel;
    }

    // Toggle provider view
    function updateProviderUI() {
        const val = apiProviderSelect.value;
        if (val === 'gemini') {
            geminiGroup.style.display = 'flex';
            nvidiaGroup.style.display = 'none';
        } else {
            geminiGroup.style.display = 'none';
            nvidiaGroup.style.display = 'flex';
        }
    }
    
    apiProviderSelect.addEventListener('change', () => {
        localStorage.setItem('api_provider', apiProviderSelect.value);
        updateProviderUI();
    });
    updateProviderUI();

    // Load saved base resume from local storage if exists
    const savedBaseResume = localStorage.getItem('base_resume');
    if (savedBaseResume) {
        baseResumeInput.value = savedBaseResume;
    }

    // Save base resume to local storage on change
    baseResumeInput.addEventListener('input', () => {
        localStorage.setItem('base_resume', baseResumeInput.value);
    });

    // Toast utility
    function showToast(message, isError = false) {
        toast.textContent = message;
        toast.style.borderColor = isError ? 'var(--danger-color)' : 'var(--primary-color)';
        toast.classList.remove('hidden');
        setTimeout(() => {
            toast.classList.add('hidden');
        }, 3000);
    }

    // Settings Modal
    btnSettings.addEventListener('click', () => {
        settingsModal.classList.remove('hidden');
        loadSavedResumes();
    });

    btnCloseSettings.addEventListener('click', () => {
        settingsModal.classList.add('hidden');
    });

    geminiKeyInput.addEventListener('change', () => {
        localStorage.setItem('gemini_api_key', geminiKeyInput.value.trim());
        showToast('Gemini API Key saved!');
    });

    geminiModelInput.addEventListener('change', () => {
        localStorage.setItem('gemini_model', geminiModelInput.value.trim());
        showToast('Gemini Model preference saved!');
    });

    nvidiaKeyInput.addEventListener('change', () => {
        localStorage.setItem('nvidia_api_key', nvidiaKeyInput.value.trim());
        showToast('NVIDIA API Key saved!');
    });

    nvidiaModelInput.addEventListener('change', () => {
        localStorage.setItem('nvidia_model', nvidiaModelInput.value.trim());
        showToast('NVIDIA Model preference saved!');
    });

    // Extract Job Description
    btnExtract.addEventListener('click', async () => {
        const url = jdUrlInput.value.trim();
        if (!url) {
            showToast('Please enter a valid Job Posting URL', true);
            return;
        }

        btnExtract.disabled = true;
        btnExtract.textContent = 'Extracting...';

        try {
            const res = await fetch('/api/extract-jd', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url })
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.detail || 'Extraction failed');
            }

            const data = await res.json();
            jobDescriptionInput.value = data.text;
            showToast('Job Description extracted successfully!');
        } catch (err) {
            showToast(err.message, true);
        } finally {
            btnExtract.disabled = false;
            btnExtract.textContent = 'Extract';
        }
    });

    // Tailor Resume
    btnTailor.addEventListener('click', async () => {
        const baseResume = baseResumeInput.value.trim();
        const jd = jobDescriptionInput.value.trim();
        
        if (!baseResume) {
            showToast('Please add your original resume content', true);
            return;
        }
        if (!jd) {
            showToast('Please add a job description or extract it from a URL', true);
            return;
        }

        const provider = apiProviderSelect.value;
        const geminiKey = geminiKeyInput.value.trim();
        const geminiModel = geminiModelInput.value.trim();
        const nvidiaKey = nvidiaKeyInput.value.trim();
        const nvidiaModel = nvidiaModelInput.value.trim();

        btnTailor.disabled = true;
        tailorSpinner.style.display = 'inline-block';
        btnTailor.innerHTML = `<span class="spinner" style="display:inline-block"></span> Tailoring...`;

        try {
            const res = await fetch('/api/tailor-resume', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    base_resume: baseResume,
                    job_description: jd,
                    provider: provider,
                    gemini_key: geminiKey || null,
                    gemini_model: geminiModel || null,
                    nvidia_key: nvidiaKey || null,
                    nvidia_model: nvidiaModel || null,
                    instructions: tailorInstructionsInput.value.trim()
                })
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.detail || 'Tailoring failed');
            }

            const data = await res.json();
            tailoredContent = data.tailored_resume;
            
            // Set content in UI
            resumeEditor.value = tailoredContent;
            renderPreview(tailoredContent);
            
            btnSave.disabled = false;
            showToast('Resume tailored successfully.');
        } catch (err) {
            showToast(err.message, true);
        } finally {
            btnTailor.disabled = false;
            btnTailor.innerHTML = 'Tailor Resume';
            tailorSpinner.style.display = 'none';
        }
    });

    // Toggle View Mode (Preview / Edit)
    btnToggleView.addEventListener('click', () => {
        if (currentMode === 'preview') {
            currentMode = 'edit';
            btnToggleView.textContent = 'Preview Mode';
            resumePreview.classList.add('hidden');
            resumeEditContainer.classList.remove('hidden');
        } else {
            currentMode = 'preview';
            btnToggleView.textContent = 'Edit Mode';
            tailoredContent = resumeEditor.value;
            renderPreview(tailoredContent);
            resumeEditContainer.classList.add('hidden');
            resumePreview.classList.remove('hidden');
        }
    });

    // Render Markdown preview
    function renderPreview(markdownText) {
        if (!markdownText) {
            resumePreview.innerHTML = `
                <div class="empty-state">
                    <span class="emoji">📝</span>
                    <p>Your tailored resume will appear here.</p>
                </div>`;
            return;
        }
        resumePreview.innerHTML = marked.parse(markdownText);
    }

    // Save Resume
    btnSave.addEventListener('click', async () => {
        const content = currentMode === 'edit' ? resumeEditor.value : tailoredContent;
        if (!content) {
            showToast('No tailored resume content to save', true);
            return;
        }

        const filename = prompt('Enter a filename for your tailored resume:', `tailored_resume_${Date.now()}.md`);
        if (!filename) return;

        try {
            const res = await fetch('/api/save-resume', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ filename, content })
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.detail || 'Save failed');
            }

            const data = await res.json();
            showToast(`Resume saved successfully to saved_resumes/${data.filename}!`);
        } catch (err) {
            showToast(err.message, true);
        }
    });

    // Load list of saved resumes
    async function loadSavedResumes() {
        try {
            const res = await fetch('/api/saved-resumes');
            if (!res.ok) throw new Error('Failed to load saved resumes');
            const data = await res.json();
            
            savedResumesList.innerHTML = '';
            if (data.resumes.length === 0) {
                savedResumesList.innerHTML = '<li class="help-text" style="padding: 1rem">No saved resumes found.</li>';
                return;
            }

            data.resumes.forEach(filename => {
                const li = document.createElement('li');
                li.innerHTML = `
                    <span>${filename}</span>
                    <span style="color: var(--text-secondary); font-size: 0.8rem">Saved in project folder</span>
                `;
                savedResumesList.appendChild(li);
            });
        } catch (err) {
            console.error(err);
        }
    }
});
