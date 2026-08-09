/**
 * @fileoverview PharmaLens OCR Scanner Controller
 * Anchored to Today: 2026-08-09
 */

"use strict";

window.PharmaLens = window.PharmaLens || {};

(function(namespace) {
    let processingTimeout1, processingTimeout2, processingTimeout3;

    // Cache elements
    let elements = {
        overlay: null,
        image: null,
        laser: null,
        statusText: null,
        overlayText: null,
        ocrBox1: null,
        ocrBox2: null,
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
        processMedicineImage();
    }

    /**
     * Cache page nodes
     */
    function cacheDOM() {
        elements.overlay = document.getElementById("loadingOverlay");
        elements.image = document.getElementById("medImage");
        elements.laser = document.getElementById("laserLine");
        elements.statusText = document.getElementById("scanStatus");
        elements.overlayText = elements.overlay ? elements.overlay.querySelector("div div") : null;
        elements.ocrBox1 = document.getElementById("ocrBox1");
        elements.ocrBox2 = document.getElementById("ocrBox2");
        elements.ocrMedName = document.getElementById("ocrMedName");
        elements.ocrStrength = document.getElementById("ocrStrength");
        elements.ocrForm = document.getElementById("ocrForm");
        elements.ocrBatch = document.getElementById("ocrBatch");
        elements.ocrExpiry = document.getElementById("ocrExpiry");
        elements.ocrMfg = document.getElementById("ocrMfg");
        elements.uploadArea = document.querySelector(".p-4.bg-surface-container-low");
    }

    /**
     * Sets up upload file triggers and drag-drop overlays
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
        
        elements.uploadArea.addEventListener("click", () => {
            fileInput.click();
        });
        
        fileInput.addEventListener("change", (e) => {
            if (e.target.files && e.target.files[0]) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    if (elements.image) {
                        elements.image.src = event.target.result;
                        processMedicineImage(); // Restart scan timeline
                    }
                };
                reader.readAsDataURL(e.target.files[0]);
            }
        });
    }

    /**
     * Triggers the simulated OCR processing logs
     */
    function processMedicineImage() {
        if (elements.overlay) {
            elements.overlay.classList.remove("opacity-0");
            elements.overlay.style.pointerEvents = "auto";
        }
        if (elements.image) elements.image.classList.add("blur-sm");
        if (elements.laser) elements.laser.style.display = "block";
        if (elements.statusText) {
            elements.statusText.innerHTML = `<span class="material-symbols-outlined text-[16px] animate-spin">sync</span> Scanning...`;
        }
        
        if (elements.ocrBox1) elements.ocrBox1.classList.add("hidden");
        if (elements.ocrBox2) elements.ocrBox2.classList.add("hidden");

        // Clear existing handles
        clearTimeout(processingTimeout1);
        clearTimeout(processingTimeout2);
        clearTimeout(processingTimeout3);

        if (elements.overlayText) elements.overlayText.textContent = "Analyzing medicine package...";
        
        processingTimeout1 = setTimeout(() => {
            if (elements.overlayText) elements.overlayText.textContent = "Extracting medicine information...";
            
            processingTimeout2 = setTimeout(() => {
                if (elements.overlayText) elements.overlayText.textContent = "Information extracted successfully.";
                
                processingTimeout3 = setTimeout(() => {
                    if (elements.overlay) {
                        elements.overlay.classList.add("opacity-0");
                        elements.overlay.style.pointerEvents = "none";
                    }
                    
                    if (elements.image) elements.image.classList.remove("blur-sm");
                    if (elements.laser) elements.laser.style.display = "none";
                    
                    if (elements.ocrBox1) elements.ocrBox1.classList.remove("hidden");
                    if (elements.ocrBox2) elements.ocrBox2.classList.remove("hidden");
                    
                    // Populate results
                    if (elements.ocrMedName) elements.ocrMedName.value = "Paracetamol";
                    const conf = document.querySelector(".confValue");
                    if (conf) conf.textContent = "98";
                    if (elements.ocrStrength) elements.ocrStrength.value = "500 mg";
                    if (elements.ocrForm) elements.ocrForm.value = "Tablet";
                    if (elements.ocrBatch) elements.ocrBatch.value = "B10245";
                    if (elements.ocrExpiry) elements.ocrExpiry.value = "2027-05";
                    if (elements.ocrMfg) elements.ocrMfg.value = "XYZ Pharma";
                    
                    window.scannedMRP = 25.00;
                    window.scannedCost = 15.00;
                    
                    if (elements.statusText) {
                        elements.statusText.innerHTML = `<span class="material-symbols-outlined text-[16px] text-[#0D9488]">check_circle</span> Extracted`;
                    }

                    const app = window.PharmaLens.App;
                    if (app) app.showToast("OCR scanning completed.", "success");
                }, 1000);
            }, 1200);
        }, 1200);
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
    namespace.triggerScan = triggerScan;
    namespace.confirmScanAndProceed = confirmScanAndProceed;

    // Run initialization
    document.addEventListener("DOMContentLoaded", init);

})(window.PharmaLens.Scanner = window.PharmaLens.Scanner || {});
