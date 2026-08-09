/**
 * @fileoverview PharmaLens Settings Configuration Controller
 * Anchored to Today: 2026-08-09
 */

"use strict";

window.PharmaLens = window.PharmaLens || {};

(function(namespace) {
    // Cache elements
    let elements = {
        lowStockInput: null,
        criticalStockInput: null,
        expiryPeriodInput: null,
        taxRateInput: null,
        prefixInput: null,
        footerInput: null,
        toggleBtn: null,
        tabContainer: null
    };

    /**
     * Initializes elements on load
     */
    function init() {
        cacheDOM();
        loadSettingsValues();
        syncThemeToggleVisuals();
    }

    /**
     * Cache page nodes
     */
    function cacheDOM() {
        elements.lowStockInput = document.getElementById("setLowStockLimit");
        elements.criticalStockInput = document.getElementById("setCriticalStock");
        elements.expiryPeriodInput = document.getElementById("setExpiryPeriod");
        elements.taxRateInput = document.getElementById("setTaxRate");
        elements.prefixInput = document.getElementById("setInvoicePrefix");
        elements.footerInput = document.getElementById("setReceiptFooter");
        elements.toggleBtn = document.getElementById("themeToggleBtn");
        elements.tabContainer = document.getElementById("settingsTabGroup");
    }

    /**
     * Populates inputs from current settings
     */
    function loadSettingsValues() {
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const settings = store.settings;

        if (elements.lowStockInput) elements.lowStockInput.value = settings.lowStockThreshold;
        if (elements.expiryPeriodInput) elements.expiryPeriodInput.value = settings.expiryWarningDays;
        if (elements.taxRateInput) elements.taxRateInput.value = settings.taxRate;
        
        if (elements.prefixInput) elements.prefixInput.value = "BILL-2026-";
        if (elements.footerInput) elements.footerInput.value = "Thank you for visiting " + settings.shopName + ". Wishing you good health!";
    }

    /**
     * Syncs visual position of theme toggle on settings load
     */
    function syncThemeToggleVisuals() {
        const isDark = document.documentElement.classList.contains("dark");
        if (elements.toggleBtn) {
            if (isDark) {
                elements.toggleBtn.className = "w-12 h-6 rounded-full bg-secondary p-1 transition-colors flex items-center";
            } else {
                elements.toggleBtn.className = "w-12 h-6 rounded-full bg-slate-300 p-1 transition-colors flex items-center";
            }
        }
    }

    /**
     * Saves preference configurations to database
     */
    function saveSettings() {
        const store = window.PharmaLens.Data ? window.PharmaLens.Data.Store : window.pharmaStore;
        if (!store) return;

        const updated = {};
        if (elements.lowStockInput) updated.lowStockThreshold = parseInt(elements.lowStockInput.value) || 10;
        if (elements.expiryPeriodInput) updated.expiryWarningDays = parseInt(elements.expiryPeriodInput.value) || 30;
        if (elements.taxRateInput) updated.taxRate = parseInt(elements.taxRateInput.value) || 0;

        store.updateSettings(updated);

        const app = window.PharmaLens.App;
        if (app) app.showToast("Settings updated successfully.", "success");
        else if (typeof showToast === "function") showToast("Settings updated successfully.", "success");

        setTimeout(() => {
            window.location.href = "index.html";
        }, 1200);
    }

    /**
     * Toggles class layout switches on document root element
     */
    function toggleTheme() {
        const isDark = document.documentElement.classList.toggle("dark");
        localStorage.setItem("dark_theme", isDark ? "true" : "false");
        
        syncThemeToggleVisuals();

        const app = window.PharmaLens.App;
        if (app) app.showToast(isDark ? "Dark theme activated." : "Light theme activated.", "info");
        else if (typeof showToast === "function") showToast(isDark ? "Dark theme activated." : "Light theme activated.", "info");
    }

    /**
     * Switch tab details panel
     */
    function switchTab(tabId) {
        if (elements.tabContainer) {
            const buttons = elements.tabContainer.querySelectorAll("button");
            buttons.forEach(btn => {
                btn.className = "px-6 py-3 text-on-surface-variant hover:text-primary transition-colors text-body-sm font-medium whitespace-nowrap";
            });
            
            // Set current tab button active
            if (event && event.currentTarget) {
                event.currentTarget.className = "px-6 py-3 border-b-2 border-secondary text-secondary text-body-sm font-semibold whitespace-nowrap active-tab";
            }
        }

        const panels = document.querySelectorAll(".settings-panel");
        panels.forEach(panel => {
            panel.classList.add("hidden");
        });

        const targetPanel = document.getElementById(`panel-${tabId}`);
        if (targetPanel) {
            targetPanel.classList.remove("hidden");
        }
    }

    // Export endpoints
    namespace.saveSettings = saveSettings;
    namespace.toggleTheme = toggleTheme;
    namespace.switchTab = switchTab;

    // Run initialization
    document.addEventListener("DOMContentLoaded", init);

})(window.PharmaLens.Settings = window.PharmaLens.Settings || {});
