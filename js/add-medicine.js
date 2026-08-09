/**
 * @fileoverview PharmaLens Add Medicine Page Controller
 * Anchored to Today: 2026-08-09
 */

"use strict";

window.PharmaLens = window.PharmaLens || {};

(function(namespace) {
    let elements = {
        form: null,
        name: null,
        generic: null,
        strength: null,
        category: null,
        manufacturer: null,
        batch: null,
        mfgDate: null,
        expiryDate: null,
        purchasePrice: null,
        mrp: null,
        sellingPrice: null,
        currentStock: null,
        minStock: null,
        supplier: null
    };

    /**
     * Initializes elements on load
     */
    function init() {
        cacheDOM();
        checkOcrAutoFill();
    }

    /**
     * Cache page elements
     */
    function cacheDOM() {
        elements.form = document.getElementById("addMedicineForm");
        elements.name = document.getElementById("medName");
        elements.generic = document.getElementById("medGeneric");
        elements.strength = document.getElementById("medStrength");
        elements.category = document.getElementById("medCategory");
        elements.manufacturer = document.getElementById("medManufacturer");
        elements.batch = document.getElementById("medBatch");
        elements.mfgDate = document.getElementById("medMfgDate");
        elements.expiryDate = document.getElementById("medExpiryDate");
        elements.purchasePrice = document.getElementById("medPurchasePrice");
        elements.mrp = document.getElementById("medMRP");
        elements.sellingPrice = document.getElementById("medSellingPrice");
        elements.currentStock = document.getElementById("medCurrentStock");
        elements.minStock = document.getElementById("medMinStock");
        elements.supplier = document.getElementById("medSupplier");
    }

    /**
     * Auto-fills details from URL search queries if redirected from simulated scanner
     */
    function checkOcrAutoFill() {
        const params = new URLSearchParams(window.location.search);
        if (params.get("scanned") === "true") {
            if (elements.name) elements.name.value = "Paracetamol 500mg";
            if (elements.generic) elements.generic.value = "Paracetamol";
            if (elements.strength) elements.strength.value = "500mg";
            if (elements.category) elements.category.value = "Tablet";
            if (elements.manufacturer) elements.manufacturer.value = "GSK Pharmaceuticals";
            if (elements.batch) elements.batch.value = "B-10245";
            if (elements.mfgDate) elements.mfgDate.value = "2025-05";
            if (elements.expiryDate) elements.expiryDate.value = "2027-05";
            if (elements.purchasePrice) elements.purchasePrice.value = "15.00";
            if (elements.mrp) elements.mrp.value = "25.00";
            if (elements.sellingPrice) elements.sellingPrice.value = "22.00";
            if (elements.currentStock) elements.currentStock.value = "100";
            if (elements.minStock) elements.minStock.value = "20";
            if (elements.supplier) elements.supplier.value = "MedCorp Distributors";
            
            const app = window.PharmaLens.App;
            if (app) app.showToast("Extracted details populated from scan.", "info");
        }
    }

    /**
     * Processes form entries with negative value checking and date guards
     */
    function handleFormSubmit(e) {
        e.preventDefault();

        const name = elements.name ? elements.name.value.trim() : "";
        const genericName = elements.generic ? elements.generic.value.trim() : "N/A";
        const strength = elements.strength ? elements.strength.value.trim() : "N/A";
        const category = elements.category ? elements.category.value : "Tablet";
        const manufacturer = elements.manufacturer ? elements.manufacturer.value.trim() : "N/A";
        const batchNumber = elements.batch ? elements.batch.value.trim() : "";
        
        const mfgInput = elements.mfgDate ? elements.mfgDate.value : "";
        const expInput = elements.expiryDate ? elements.expiryDate.value : "";
        
        const manufacturingDate = mfgInput ? `${mfgInput}-01` : "2025-01-01";
        const expiryDate = expInput ? `${expInput}-01` : "2027-01-01";

        const purchasePrice = elements.purchasePrice ? parseFloat(elements.purchasePrice.value) || 0.0 : 0.0;
        const mrp = elements.mrp ? parseFloat(elements.mrp.value) || 0.0 : 0.0;
        const sellingPrice = elements.sellingPrice ? parseFloat(elements.sellingPrice.value) || 0.0 : 0.0;
        const currentStock = elements.currentStock ? parseInt(elements.currentStock.value) || 0 : 0;
        const minimumStock = elements.minStock ? parseInt(elements.minStock.value) || 10 : 10;
        const supplier = elements.supplier ? elements.supplier.value : "N/A";

        const app = window.PharmaLens.App;
        const toast = app ? app.showToast : window.showToast;

        if (!name || !batchNumber || !expInput) {
            if (toast) toast("Please fill out all required fields marked with *", "error");
            return;
        }

        if (purchasePrice < 0 || mrp < 0 || sellingPrice < 0) {
            if (toast) toast("Price fields cannot be negative.", "error");
            return;
        }

        if (currentStock < 0 || minimumStock < 0) {
            if (toast) toast("Stock quantity cannot be negative.", "error");
            return;
        }

        const expDateObj = new Date(expiryDate);
        const todayObj = new Date(window.PharmaLens.TODAY_DATE || window.TODAY_DATE);
        if (expDateObj <= todayObj) {
            const confirmCall = app ? app.showConfirm : window.showConfirm;
            if (typeof confirmCall === "function") {
                confirmCall(
                    "Warning: Near Expiry",
                    "The expiry date you entered is in the past or today. Are you sure you want to add this medicine?",
                    () => commitMedDetails({
                        name, genericName, strength, category, manufacturer,
                        batchNumber, manufacturingDate, expiryDate, purchasePrice,
                        mrp, sellingPrice, currentStock, minimumStock, supplier
                    })
                );
                return;
            }
        }

        commitMedDetails({
            name, genericName, strength, category, manufacturer,
            batchNumber, manufacturingDate, expiryDate, purchasePrice,
            mrp, sellingPrice, currentStock, minimumStock, supplier
        });
    }

    function commitMedDetails(medData) {
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (store) {
            store.addMedicine(medData);
        }
        window.location.href = "medicines.html?added=true";
    }

    // Export submit handle
    namespace.handleFormSubmit = handleFormSubmit;

    // Run initialization
    document.addEventListener("DOMContentLoaded", init);

})(window.PharmaLens.AddMedicine = window.PharmaLens.AddMedicine || {});
