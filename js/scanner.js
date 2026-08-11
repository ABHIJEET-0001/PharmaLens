/**
 * @fileoverview PharmaLens Advanced OCR Scanner Controller
 * Anchored to Today: 2026-08-09
 */

"use strict";

window.PharmaLens = window.PharmaLens || {};

(function(namespace) {
    let activePresetIndex = 0;
    let isScanning = false;
    let ocrTimers = [];

    // Preset Catalog Mock Database
    const PRESETS = [
        {
            name: "Paracetamol",
            strength: "500 mg",
            form: "Tablet",
            batch: "B10245",
            expiry: "2027-05",
            mfg: "Cipla Ltd",
            mrp: 28.00,
            cost: 18.00,
            confidence: 98,
            themeColor: "#0ea5e9",
            svg: `
                <svg width="100%" height="100%" viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" class="w-full h-full select-none">
                    <defs>
                        <linearGradient id="bgGrad0" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="#ffffff"/>
                            <stop offset="100%" stop-color="#f0f9ff"/>
                        </linearGradient>
                        <linearGradient id="headGrad0" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stop-color="#0284c7"/>
                            <stop offset="100%" stop-color="#0ea5e9"/>
                        </linearGradient>
                    </defs>
                    <rect x="10" y="10" width="380" height="280" rx="12" fill="url(#bgGrad0)" stroke="#cbd5e1" stroke-width="2"/>
                    <path d="M10 25 C 10 25, 100 40, 200 20 C 300 0, 390 25, 390 25 L390 10 L10 10 Z" fill="url(#headGrad0)"/>
                    <rect x="330" y="40" width="30" height="30" rx="6" fill="#0ea5e9" opacity="0.1"/>
                    <path d="M340 55 L350 55 M345 50 L345 60" stroke="#0ea5e9" stroke-width="3" stroke-linecap="round"/>
                    <text x="30" y="85" font-family="'Geist', sans-serif" font-size="28" font-weight="700" fill="#0f172a">Paracetamol</text>
                    <text x="30" y="110" font-family="'Geist', sans-serif" font-size="16" font-weight="600" fill="#0ea5e9">500 mg Tablets</text>
                    <text x="30" y="140" font-family="'Geist', sans-serif" font-size="10" font-weight="bold" fill="#64748b" letter-spacing="1">10 TABLETS • ANALGESIC</text>
                    <rect x="30" y="155" width="340" height="1" fill="#e2e8f0"/>
                    <text x="30" y="190" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="600" fill="#334155">BATCH: B10245</text>
                    <text x="30" y="210" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="600" fill="#334155">EXPIRY: 2027-05</text>
                    <text x="30" y="230" font-family="'Geist', sans-serif" font-size="11" font-weight="600" fill="#64748b">MFG: Cipla Ltd</text>
                    <g transform="translate(30, 252)">
                        <rect x="0" y="0" width="3" height="20" fill="#1e293b"/>
                        <rect x="5" y="0" width="1" height="20" fill="#1e293b"/>
                        <rect x="8" y="0" width="2" height="20" fill="#1e293b"/>
                        <rect x="12" y="0" width="4" height="20" fill="#1e293b"/>
                        <rect x="18" y="0" width="1" height="20" fill="#1e293b"/>
                        <rect x="21" y="0" width="3" height="20" fill="#1e293b"/>
                        <rect x="26" y="0" width="2" height="20" fill="#1e293b"/>
                        <rect x="30" y="0" width="1" height="20" fill="#1e293b"/>
                        <text x="40" y="13" font-family="'JetBrains Mono', monospace" font-size="8" fill="#64748b">8 901117 002451</text>
                    </g>
                </svg>
            `,
            boxes: {
                name: { top: 20, left: 6, width: 65, height: 11, label: "MED_NAME (98%)" },
                strength: { top: 32, left: 6, width: 33, height: 8, label: "STRENGTH (99%)" },
                form: { top: 40, left: 6, width: 38, height: 7, label: "FORM (100%)" },
                batch: { top: 58, left: 6, width: 35, height: 7, label: "BATCH (85%)" },
                expiry: { top: 65, left: 6, width: 35, height: 7, label: "EXP_DATE (92%)" },
                mfg: { top: 72, left: 6, width: 35, height: 7, label: "MANUFACTURER (95%)" }
            },
            logs: [
                "Initializing Neural Engine... OK",
                "Acquiring high-resolution package surface scan...",
                "Running edge alignment filter...",
                "Detecting text bounding boxes...",
                "Segmenting text nodes: Found 6 data anchors.",
                "Analyzing Entity [Medicine Name] -> 'Paracetamol' (98% Conf)",
                "Analyzing Entity [Strength] -> '500 mg' (99% Conf)",
                "Analyzing Entity [Form Category] -> 'Tablet' (100% Conf)",
                "Analyzing Entity [Batch Number] -> 'B10245' (85% Conf)",
                "Analyzing Entity [Expiry Date] -> '2027-05' (92% Conf)",
                "Analyzing Entity [Manufacturer] -> 'Cipla Ltd' (95% Conf)",
                "Performing database validation checklist... Success",
                "Data extraction completed successfully."
            ]
        },
        {
            name: "Amoxicillin",
            strength: "250 mg",
            form: "Capsule",
            batch: "AM-889A",
            expiry: "2026-12",
            mfg: "Alkem Laboratories",
            mrp: 15.00,
            cost: 10.00,
            confidence: 96,
            themeColor: "#f59e0b",
            svg: `
                <svg width="100%" height="100%" viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" class="w-full h-full select-none">
                    <defs>
                        <linearGradient id="bgGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="#ffffff"/>
                            <stop offset="100%" stop-color="#fffbeb"/>
                        </linearGradient>
                        <linearGradient id="headGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stop-color="#d97706"/>
                            <stop offset="100%" stop-color="#f59e0b"/>
                        </linearGradient>
                    </defs>
                    <rect x="10" y="10" width="380" height="280" rx="12" fill="url(#bgGrad1)" stroke="#cbd5e1" stroke-width="2"/>
                    <path d="M10 25 C 10 25, 100 40, 200 20 C 300 0, 390 25, 390 25 L390 10 L10 10 Z" fill="url(#headGrad1)"/>
                    <g transform="translate(330, 40)" opacity="0.8">
                        <rect x="5" y="0" width="12" height="24" rx="6" fill="#d97706" transform="rotate(45, 11, 12)"/>
                        <rect x="5" y="12" width="12" height="12" rx="0" fill="#f59e0b" transform="rotate(45, 11, 12)" clip-path="inset(6px 0px 0px 0px)"/>
                    </g>
                    <text x="30" y="85" font-family="'Geist', sans-serif" font-size="28" font-weight="700" fill="#0f172a">Amoxicillin</text>
                    <text x="30" y="110" font-family="'Geist', sans-serif" font-size="16" font-weight="600" fill="#d97706">250 mg Capsules</text>
                    <text x="30" y="140" font-family="'Geist', sans-serif" font-size="10" font-weight="bold" fill="#64748b" letter-spacing="1">15 CAPSULES • ANTIBIOTIC</text>
                    <rect x="30" y="155" width="340" height="1" fill="#e2e8f0"/>
                    <text x="30" y="190" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="600" fill="#334155">BATCH: AM-889A</text>
                    <text x="30" y="210" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="600" fill="#334155">EXPIRY: 2026-12</text>
                    <text x="30" y="230" font-family="'Geist', sans-serif" font-size="11" font-weight="600" fill="#64748b">MFG: Alkem Laboratories</text>
                    <g transform="translate(30, 252)">
                        <rect x="0" y="0" width="3" height="20" fill="#1e293b"/>
                        <rect x="4" y="0" width="2" height="20" fill="#1e293b"/>
                        <rect x="8" y="0" width="1" height="20" fill="#1e293b"/>
                        <rect x="11" y="0" width="3" height="20" fill="#1e293b"/>
                        <rect x="16" y="0" width="2" height="20" fill="#1e293b"/>
                        <rect x="20" y="0" width="4" height="20" fill="#1e293b"/>
                        <rect x="26" y="0" width="1" height="20" fill="#1e293b"/>
                        <text x="38" y="13" font-family="'JetBrains Mono', monospace" font-size="8" fill="#64748b">8 902241 112093</text>
                    </g>
                </svg>
            `,
            boxes: {
                name: { top: 20, left: 6, width: 62, height: 11, label: "MED_NAME (96%)" },
                strength: { top: 32, left: 6, width: 38, height: 8, label: "STRENGTH (98%)" },
                form: { top: 40, left: 6, width: 42, height: 7, label: "FORM (100%)" },
                batch: { top: 58, left: 6, width: 35, height: 7, label: "BATCH (90%)" },
                expiry: { top: 65, left: 6, width: 35, height: 7, label: "EXP_DATE (94%)" },
                mfg: { top: 72, left: 6, width: 45, height: 7, label: "MANUFACTURER (97%)" }
            },
            logs: [
                "Initializing Neural Engine... OK",
                "Acquiring high-resolution package surface scan...",
                "Running perspective distortion correction...",
                "Detecting text bounding boxes...",
                "Segmenting text nodes: Found 6 data anchors.",
                "Analyzing Entity [Medicine Name] -> 'Amoxicillin' (96% Conf)",
                "Analyzing Entity [Strength] -> '250 mg' (98% Conf)",
                "Analyzing Entity [Form Category] -> 'Capsule' (100% Conf)",
                "Analyzing Entity [Batch Number] -> 'AM-889A' (90% Conf)",
                "Analyzing Entity [Expiry Date] -> '2026-12' (94% Conf)",
                "Analyzing Entity [Manufacturer] -> 'Alkem Laboratories' (97% Conf)",
                "Performing database validation checklist... Success",
                "Data extraction completed successfully."
            ]
        },
        {
            name: "Omeprazole",
            strength: "20 mg",
            form: "Capsule",
            batch: "OM-992C",
            expiry: "2026-09",
            mfg: "Dr. Reddy's",
            mrp: 38.00,
            cost: 25.00,
            confidence: 97,
            themeColor: "#0d9488",
            svg: `
                <svg width="100%" height="100%" viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" class="w-full h-full select-none">
                    <defs>
                        <linearGradient id="bgGrad2" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="#ffffff"/>
                            <stop offset="100%" stop-color="#f0fdf4"/>
                        </linearGradient>
                        <linearGradient id="headGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stop-color="#0d9488"/>
                            <stop offset="100%" stop-color="#14b8a6"/>
                        </linearGradient>
                    </defs>
                    <rect x="10" y="10" width="380" height="280" rx="12" fill="url(#bgGrad2)" stroke="#cbd5e1" stroke-width="2"/>
                    <path d="M10 25 C 10 25, 100 40, 200 20 C 300 0, 390 25, 390 25 L390 10 L10 10 Z" fill="url(#headGrad2)"/>
                    <circle cx="345" cy="55" r="14" fill="#0d9488" opacity="0.1"/>
                    <circle cx="345" cy="55" r="8" fill="none" stroke="#0d9488" stroke-width="2.5"/>
                    <text x="30" y="85" font-family="'Geist', sans-serif" font-size="28" font-weight="700" fill="#0f172a">Omeprazole</text>
                    <text x="30" y="110" font-family="'Geist', sans-serif" font-size="16" font-weight="600" fill="#0d9488">20 mg Capsules</text>
                    <text x="30" y="140" font-family="'Geist', sans-serif" font-size="10" font-weight="bold" fill="#64748b" letter-spacing="1">20 DELAY-RELEASE CAPSULES</text>
                    <rect x="30" y="155" width="340" height="1" fill="#e2e8f0"/>
                    <text x="30" y="190" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="600" fill="#334155">BATCH: OM-992C</text>
                    <text x="30" y="210" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="600" fill="#334155">EXPIRY: 2026-09</text>
                    <text x="30" y="230" font-family="'Geist', sans-serif" font-size="11" font-weight="600" fill="#64748b">MFG: Dr. Reddy's</text>
                    <g transform="translate(30, 252)">
                        <rect x="0" y="0" width="2" height="20" fill="#1e293b"/>
                        <rect x="4" y="0" width="1" height="20" fill="#1e293b"/>
                        <rect x="7" y="0" width="4" height="20" fill="#1e293b"/>
                        <rect x="13" y="0" width="2" height="20" fill="#1e293b"/>
                        <rect x="17" y="0" width="1" height="20" fill="#1e293b"/>
                        <rect x="20" y="0" width="3" height="20" fill="#1e293b"/>
                        <rect x="25" y="0" width="2" height="20" fill="#1e293b"/>
                        <text x="35" y="13" font-family="'JetBrains Mono', monospace" font-size="8" fill="#64748b">8 903322 892019</text>
                    </g>
                </svg>
            `,
            boxes: {
                name: { top: 20, left: 6, width: 60, height: 11, label: "MED_NAME (97%)" },
                strength: { top: 32, left: 6, width: 38, height: 8, label: "STRENGTH (97%)" },
                form: { top: 40, left: 6, width: 50, height: 7, label: "FORM (100%)" },
                batch: { top: 58, left: 6, width: 35, height: 7, label: "BATCH (91%)" },
                expiry: { top: 65, left: 6, width: 35, height: 7, label: "EXP_DATE (95%)" },
                mfg: { top: 72, left: 6, width: 33, height: 7, label: "MANUFACTURER (96%)" }
            },
            logs: [
                "Initializing Neural Engine... OK",
                "Acquiring high-resolution package surface scan...",
                "Running perspective distortion correction...",
                "Detecting text bounding boxes...",
                "Segmenting text nodes: Found 6 data anchors.",
                "Analyzing Entity [Medicine Name] -> 'Omeprazole' (97% Conf)",
                "Analyzing Entity [Strength] -> '20 mg' (97% Conf)",
                "Analyzing Entity [Form Category] -> 'Capsule' (100% Conf)",
                "Analyzing Entity [Batch Number] -> 'OM-992C' (91% Conf)",
                "Analyzing Entity [Expiry Date] -> '2026-09' (95% Conf)",
                "Analyzing Entity [Manufacturer] -> 'Dr. Reddy\\'s' (96% Conf)",
                "Performing database validation checklist... Success",
                "Data extraction completed successfully."
            ]
        }
    ];

    // Cache elements
    let elements = {
        overlay: null,
        image: null,
        svgOverlay: null,
        laser: null,
        statusText: null,
        boxesOverlay: null,
        activeStatusLabel: null,
        diagnosticLogs: null,
        progressBar: null,
        progressPercentage: null,
        ocrMedName: null,
        ocrStrength: null,
        ocrForm: null,
        ocrBatch: null,
        ocrExpiry: null,
        ocrMfg: null,
        uploadArea: null
    };

    /**
     * Initializes components and binds drag-drop upload handlers
     */
    function init() {
        cacheDOM();
        initUploadListeners();
        initFormInteractions();
        selectPreset(0); // Load default Paracetamol preset
    }

    /**
     * Cache page nodes
     */
    function cacheDOM() {
        elements.overlay = document.getElementById("loadingOverlay");
        elements.image = document.getElementById("medImage");
        elements.svgOverlay = document.getElementById("svgPackagingOverlay");
        elements.laser = document.getElementById("laserLine");
        elements.statusText = document.getElementById("scanStatus");
        elements.boxesOverlay = document.getElementById("ocrBoxesOverlay");
        elements.activeStatusLabel = document.getElementById("activeStatusLabel");
        elements.diagnosticLogs = document.getElementById("diagnosticLogs");
        elements.progressBar = document.getElementById("ocrProgressBar");
        elements.progressPercentage = document.getElementById("progressPercentage");
        elements.ocrMedName = document.getElementById("ocrMedName");
        elements.ocrStrength = document.getElementById("ocrStrength");
        elements.ocrForm = document.getElementById("ocrForm");
        elements.ocrBatch = document.getElementById("ocrBatch");
        elements.ocrExpiry = document.getElementById("ocrExpiry");
        elements.ocrMfg = document.getElementById("ocrMfg");
        elements.uploadArea = document.querySelector(".bg-slate-900.border-b");
    }

    /**
     * Selector button states updating
     */
    function selectPreset(index) {
        if (isScanning) return;
        activePresetIndex = index;

        // Visual selection indicator
        for (let i = 0; i < 3; i++) {
            const btn = document.getElementById(`presetBtn-${i}`);
            if (btn) {
                if (i === index) {
                    btn.className = "px-4 py-2 border rounded-lg text-xs font-semibold flex items-center gap-2 transition-all duration-200 bg-secondary/5 border-secondary text-secondary";
                    const dot = btn.querySelector("span");
                    if (dot) dot.className = "w-2.5 h-2.5 rounded-full bg-secondary animate-pulse";
                } else {
                    btn.className = "px-4 py-2 border rounded-lg text-xs font-semibold flex items-center gap-2 transition-all duration-200 border-outline-variant text-on-surface-variant hover:border-secondary hover:text-secondary bg-surface-container-lowest";
                    const dot = btn.querySelector("span");
                    if (dot) {
                        const colors = ["bg-secondary", "bg-[#F59E0B]", "bg-[#0D9488]"];
                        dot.className = `w-2.5 h-2.5 rounded-full ${colors[i]}`;
                    }
                }
            }
        }

        // Load Preset SVG Mockup
        const preset = PRESETS[index];
        if (elements.svgOverlay) {
            elements.svgOverlay.innerHTML = preset.svg;
        }
        if (elements.image) {
            elements.image.classList.add("hidden");
        }

        // Clear values
        clearFormFields();
        if (elements.statusText) {
            elements.statusText.innerHTML = `<span class="material-symbols-outlined text-[16px] text-outline">pending</span> Ready`;
        }

        // Start scanning automatically
        processMedicineImage();
    }

    function clearFormFields() {
        if (elements.ocrMedName) elements.ocrMedName.value = "";
        if (elements.ocrStrength) elements.ocrStrength.value = "";
        if (elements.ocrBatch) elements.ocrBatch.value = "";
        if (elements.ocrExpiry) elements.ocrExpiry.value = "";
        if (elements.ocrMfg) elements.ocrMfg.value = "";
        if (elements.boxesOverlay) elements.boxesOverlay.innerHTML = "";
        const conf = document.querySelector(".confValue");
        if (conf) conf.textContent = "--";
    }

    /**
     * Binds hover linking interactions between inputs and bounding boxes
     */
    function initFormInteractions() {
        const groups = document.querySelectorAll(".ocr-form-group");
        groups.forEach(group => {
            const field = group.getAttribute("data-field");
            if (!field) return;

            const input = group.querySelector("input, select");
            const highlightBox = () => {
                const boxEl = document.getElementById(`ocr-bbox-${field}`);
                if (boxEl) {
                    boxEl.style.borderColor = "#38bdf8";
                    boxEl.style.backgroundColor = "rgba(56, 189, 248, 0.25)";
                    boxEl.style.transform = "scale(1.04)";
                    boxEl.style.boxShadow = "0 0 8px #38bdf850";
                }
            };
            const removeHighlight = () => {
                const boxEl = document.getElementById(`ocr-bbox-${field}`);
                if (boxEl) {
                    boxEl.style.borderColor = "#0D9488";
                    boxEl.style.backgroundColor = "rgba(13, 148, 136, 0.04)";
                    boxEl.style.transform = "scale(1)";
                    boxEl.style.boxShadow = "0 0 4px rgba(13, 148, 136, 0.18)";
                }
            };

            group.addEventListener("mouseenter", highlightBox);
            group.addEventListener("mouseleave", removeHighlight);
            if (input) {
                input.addEventListener("focus", highlightBox);
                input.addEventListener("blur", removeHighlight);
            }
        });
    }

    /**
     * Sets up upload file triggers
     */
    function initUploadListeners() {
        if (!elements.uploadArea) return;
        
        elements.uploadArea.style.cursor = "pointer";
        elements.uploadArea.title = "Drag and drop or click to upload packaging image";
        
        const fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.accept = "image/*";
        fileInput.className = "hidden";
        document.body.appendChild(fileInput);
        
        elements.uploadArea.addEventListener("click", (e) => {
            if (e.target.closest("#ocrBoxesOverlay")) return;
            fileInput.click();
        });
        
        fileInput.addEventListener("change", (e) => {
            if (e.target.files && e.target.files[0]) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    if (elements.image) {
                        elements.image.src = event.target.result;
                        elements.image.classList.remove("hidden");
                    }
                    if (elements.svgOverlay) {
                        elements.svgOverlay.innerHTML = "";
                    }
                    // Cycle preset to simulate matching OCR findings
                    activePresetIndex = (activePresetIndex + 1) % 3;
                    processMedicineImage();
                };
                reader.readAsDataURL(e.target.files[0]);
            }
        });
    }

    /**
     * Triggers the simulated OCR processing logs
     */
    function processMedicineImage() {
        if (isScanning) return;
        isScanning = true;

        ocrTimers.forEach(clearTimeout);
        ocrTimers = [];

        if (elements.overlay) {
            elements.overlay.classList.remove("hidden");
            elements.overlay.style.opacity = "1";
        }
        if (elements.svgOverlay) elements.svgOverlay.classList.add("blur-sm");
        if (elements.image) elements.image.classList.add("blur-sm");
        
        if (elements.laser) {
            elements.laser.style.display = "block";
            elements.laser.style.top = "0%";
        }
        if (elements.statusText) {
            elements.statusText.innerHTML = `<span class="material-symbols-outlined text-[16px] animate-spin">sync</span> Scanning...`;
        }
        if (elements.diagnosticLogs) elements.diagnosticLogs.innerHTML = "";
        if (elements.progressBar) elements.progressBar.style.width = "0%";
        if (elements.progressPercentage) elements.progressPercentage.textContent = "0%";
        if (elements.boxesOverlay) elements.boxesOverlay.innerHTML = "";

        // Reset step checklist indicators
        for (let i = 0; i < 4; i++) {
            const phaseEl = document.getElementById(`phase-${i}`);
            if (phaseEl) {
                phaseEl.className = "flex items-center gap-2 text-slate-500 font-mono text-xs";
                phaseEl.querySelector("span").textContent = "circle";
            }
        }

        const preset = PRESETS[activePresetIndex];
        const totalLogs = preset.logs.length;
        const totalDuration = 4500;

        // 1. Diagnostics Logging Loop
        preset.logs.forEach((logText, logIdx) => {
            const logDelay = (logIdx / totalLogs) * 3800;
            const timer = setTimeout(() => {
                printTerminalLog(logText);
                
                const progress = Math.min(Math.floor(((logIdx + 1) / totalLogs) * 98), 100);
                if (elements.progressBar) elements.progressBar.style.width = `${progress}%`;
                if (elements.progressPercentage) elements.progressPercentage.textContent = `${progress}%`;
                
                // Map log thresholds to pipeline stages checkmarks
                if (logIdx === 0) setPipelineStage(0, "active");
                if (logIdx === 3) { setPipelineStage(0, "done"); setPipelineStage(1, "active"); }
                if (logIdx === 5) { setPipelineStage(1, "done"); setPipelineStage(2, "active"); }
                if (logIdx === 10) { setPipelineStage(2, "done"); setPipelineStage(3, "active"); }
                if (logIdx === 12) setPipelineStage(3, "done");

                // Sync laser slider position
                if (elements.laser) {
                    const laserPos = (logIdx / totalLogs) * 100;
                    elements.laser.style.top = `${laserPos}%`;
                }

                // Add bounding box preview dynamically as text items are extracted
                if (logText.includes("Analyzing Entity")) {
                    let field = "";
                    if (logText.includes("Medicine Name")) field = "name";
                    else if (logText.includes("Strength")) field = "strength";
                    else if (logText.includes("Form")) field = "form";
                    else if (logText.includes("Batch Number")) field = "batch";
                    else if (logText.includes("Expiry Date")) field = "expiry";
                    else if (logText.includes("Manufacturer")) field = "mfg";
                    
                    if (field && preset.boxes[field]) {
                        renderScanBoundingBox(field, preset.boxes[field], preset.themeColor, true);
                    }
                }
            }, logDelay);
            ocrTimers.push(timer);
        });

        // 2. Scan Completion Trigger
        const completionTimer = setTimeout(() => {
            for (let i = 0; i < 4; i++) setPipelineStage(i, "done");
            if (elements.progressBar) elements.progressBar.style.width = "100%";
            if (elements.progressPercentage) elements.progressPercentage.textContent = "100%";

            if (elements.overlay) {
                elements.overlay.style.opacity = "0";
                setTimeout(() => elements.overlay.classList.add("hidden"), 500);
            }

            if (elements.svgOverlay) elements.svgOverlay.classList.remove("blur-sm");
            if (elements.image) elements.image.classList.remove("blur-sm");
            if (elements.laser) elements.laser.style.display = "none";

            // Fill details form
            if (elements.ocrMedName) elements.ocrMedName.value = preset.name;
            const conf = document.querySelector(".confValue");
            if (conf) conf.textContent = preset.confidence;
            if (elements.ocrStrength) elements.ocrStrength.value = preset.strength;
            if (elements.ocrForm) elements.ocrForm.value = preset.form;
            if (elements.ocrBatch) elements.ocrBatch.value = preset.batch;
            if (elements.ocrExpiry) elements.ocrExpiry.value = preset.expiry;
            if (elements.ocrMfg) elements.ocrMfg.value = preset.mfg;

            window.scannedMRP = preset.mrp;
            window.scannedCost = preset.cost;

            // Change temporary yellow scanner boxes into permanent interactive neon green boxes
            if (elements.boxesOverlay) elements.boxesOverlay.innerHTML = "";
            for (let key in preset.boxes) {
                renderScanBoundingBox(key, preset.boxes[key], "#0D9488", false);
            }

            if (elements.statusText) {
                elements.statusText.innerHTML = `<span class="material-symbols-outlined text-[16px] text-[#0D9488]">check_circle</span> Extracted`;
            }

            const app = window.PharmaLens.App;
            if (app) app.showToast(`${preset.name} package scanned.`, "success");

            isScanning = false;
        }, totalDuration);
        ocrTimers.push(completionTimer);
    }

    /**
     * Renders a floating, absolute bounding box overlay on image
     */
    function renderScanBoundingBox(field, boxData, color, isActive) {
        if (!elements.boxesOverlay) return;

        const box = document.createElement("div");
        box.id = `ocr-bbox-${field}`;
        box.style.position = "absolute";
        box.style.top = `${boxData.top}%`;
        box.style.left = `${boxData.left}%`;
        box.style.width = `${boxData.width}%`;
        box.style.height = `${boxData.height}%`;
        box.style.borderRadius = "4px";
        box.style.transition = "all 0.2s ease-in-out";
        box.style.cursor = "pointer";

        if (isActive) {
            box.style.border = `2px dashed #f59e0b`;
            box.style.backgroundColor = `rgba(245, 158, 11, 0.12)`;
            box.className = "animate-pulse";
        } else {
            box.style.border = `1.5px solid ${color}`;
            box.style.backgroundColor = `rgba(13, 148, 136, 0.04)`;
            box.style.boxShadow = `0 0 4px ${color}30`;
            box.className = "group/box";

            box.innerHTML = `
                <span class="absolute left-0 bottom-full mb-1 opacity-0 group-hover/box:opacity-100 transition-opacity duration-200 bg-slate-900 text-white text-[9px] font-mono px-1.5 py-0.5 rounded whitespace-nowrap z-20 pointer-events-none border border-slate-700 shadow-md">
                    ${boxData.label}
                </span>
            `;

            box.addEventListener("mouseenter", () => {
                box.style.transform = "scale(1.04)";
                box.style.backgroundColor = `rgba(13, 148, 136, 0.2)`;
                box.style.borderColor = "#38bdf8";
                box.style.boxShadow = "0 0 8px #38bdf850";

                const formGroup = document.querySelector(`.ocr-form-group[data-field="${field}"]`);
                if (formGroup) {
                    formGroup.classList.add("bg-secondary-container/10", "border-secondary/30");
                    formGroup.style.transform = "translateX(4px)";
                }
            });

            box.addEventListener("mouseleave", () => {
                box.style.transform = "scale(1)";
                box.style.backgroundColor = `rgba(13, 148, 136, 0.04)`;
                box.style.borderColor = color;
                box.style.boxShadow = `0 0 4px ${color}30`;

                const formGroup = document.querySelector(`.ocr-form-group[data-field="${field}"]`);
                if (formGroup) {
                    formGroup.classList.remove("bg-secondary-container/10", "border-secondary/30");
                    formGroup.style.transform = "translateX(0px)";
                }
            });

            box.addEventListener("click", () => {
                const input = document.querySelector(`.ocr-form-group[data-field="${field}"] input, .ocr-form-group[data-field="${field}"] select`);
                if (input) input.focus();
            });
        }

        elements.boxesOverlay.appendChild(box);
    }

    /**
     * Prints styled lines to scrolling HUD console
     */
    function printTerminalLog(text) {
        if (!elements.diagnosticLogs) return;

        const logRow = document.createElement("div");
        logRow.className = "flex items-start gap-1 font-mono leading-relaxed";
        
        let colorClass = "text-sky-400";
        let prefix = "•";

        if (text.includes("OK") || text.includes("Success")) {
            colorClass = "text-[#0D9488]";
            prefix = "[OK]";
        } else if (text.includes("Initializing") || text.includes("Running") || text.includes("Segmenting")) {
            colorClass = "text-slate-400";
            prefix = "[RUN]";
        } else if (text.includes("Entity")) {
            colorClass = "text-sky-300 font-semibold";
            prefix = "[DAT]";
        }

        logRow.innerHTML = `<span class="text-slate-600">${prefix}</span> <span class="${colorClass}">${text}</span>`;
        elements.diagnosticLogs.appendChild(logRow);
        elements.diagnosticLogs.scrollTop = elements.diagnosticLogs.scrollHeight;

        if (elements.activeStatusLabel) {
            elements.activeStatusLabel.textContent = text;
        }
    }

    /**
     * Modifies pipeline checklist checkbox icons and class colors
     */
    function setPipelineStage(stageId, state) {
        const el = document.getElementById(`phase-${stageId}`);
        if (!el) return;

        const icon = el.querySelector("span.material-symbols-outlined");

        if (state === "active") {
            el.className = "flex items-center gap-2 text-sky-400 font-mono text-xs font-semibold animate-pulse";
            if (icon) icon.textContent = "hourglass_empty";
        } else if (state === "done") {
            el.className = "flex items-center gap-2 text-[#0D9488] font-mono text-xs";
            if (icon) icon.textContent = "check_circle";
        }
    }

    function triggerScan() {
        processMedicineImage();
    }

    /**
     * Adds the scanned item details directly to catalog database
     */
    function confirmScanAndProceed() {
        const name = elements.ocrMedName ? elements.ocrMedName.value.trim() : "";
        const strength = elements.ocrStrength ? elements.ocrStrength.value.trim() : "";
        const formCategory = elements.ocrForm ? elements.ocrForm.value : "Tablet";
        const batch = elements.ocrBatch ? elements.ocrBatch.value.trim() : "";
        const expiry = elements.ocrExpiry ? elements.ocrExpiry.value.trim() : "";
        const manufacturer = elements.ocrMfg ? elements.ocrMfg.value.trim() : "";
        
        const app = window.PharmaLens.App;
        const toast = app ? app.showToast : window.showToast;

        if (!name || !batch || !expiry) {
            if (toast) toast("Extracted fields cannot be left empty.", "error");
            return;
        }

        const expDateStr = expiry.includes("-") ? `${expiry}-01` : "2027-05-01";

        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (store) {
            store.addMedicine({
                name: `${name} ${strength}`,
                genericName: name,
                strength: strength,
                category: formCategory === "Tablet" ? "Tablets" : (formCategory === "Capsule" ? "Capsules" : "Syrups"),
                manufacturer: manufacturer,
                batchNumber: batch,
                manufacturingDate: "2025-05-01",
                expiryDate: expDateStr,
                purchasePrice: window.scannedCost || 15.00,
                mrp: window.scannedMRP || 25.00,
                sellingPrice: (window.scannedMRP || 25.00) - 3.00,
                currentStock: 100,
                minimumStock: 20,
                supplier: "MedCorp Distributors"
            });
        }

        window.location.href = "medicines.html?added=true";
    }

    // Export variables
    namespace.selectPreset = selectPreset;
    namespace.triggerScan = triggerScan;
    namespace.confirmScanAndProceed = confirmScanAndProceed;

    // Run initialization
    document.addEventListener("DOMContentLoaded", init);

})(window.PharmaLens.Scanner = window.PharmaLens.Scanner || {});
