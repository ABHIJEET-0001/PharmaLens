# PharmaLens Healthcare Dashboard

PharmaLens is an enterprise-grade, high-performance, and fully interactive client-side Pharmacy & Clinical Logistics Dashboard. Built with premium aesthetics and optimized using professional software engineering patterns, PharmaLens streamlines medication cataloging, POS prescription billing, inventory control, automated alert workflows, and business intelligence analytics.

---

## 🌟 Key Features

*   **💳 POS Prescription Billing (`billing.html`)**: Interactive checkout basket supporting cash, UPI, and card payments. Features stock threshold validations and generates printable receipt sheets.
*   **📷 AI OCR Scanner (`scanner.html`)**: Simulated OCR scanner that extracts medicine strength, form, category, batch, and expiry dates directly from uploaded packaging images.
*   **📦 Inventory Management (`inventory.html`)**: Live stock metrics with automated visual indicator progress bars matching threshold parameters. Supporting direct vendor replenishment order requests.
*   **📆 Expiry Management (`expiry.html`)**: Expiry bento tracking layout with built-in write-off mitigations: Applying promo clearance markdowns, marking batches as damaged, or logging Return to Vendor (RTV) requests.
*   **📈 Business Analytics (`analytics.html`)**: 7-day, 30-day, and 1-year filters for analyzing revenue growth trends, profit margins, and fast/slow-moving category performance.
*   **💬 AI Business Analyst (`ai-analyst.html`)**: Natural language chat interface that processes metrics queries (e.g. reorder recommendations, category dips) and replies dynamically using real-time database numbers.
*   **🔔 Central Alerts Feed (`alerts.html`)**: Categorized alert feed (critical, warnings, insights) with dynamic badges and read/dismiss event workflows.

---

## 🏗️ Software Architecture & Technical Optimizations

The application is structured to replicate production-grade runtime efficiency in a client-side environment:

1.  **Encapsulated Namespaces**: All modules enforce `"use strict";` and register their properties under the global `window.PharmaLens` namespace (e.g. `window.PharmaLens.Data`, `window.PharmaLens.Billing`). This isolates execution contexts and eliminates namespace pollution.
2.  **DOM Selector Caching**: Interactive elements are queried once on page load and stored inside local variables. This avoids expensive repeated DOM lookups on user actions.
3.  **Reactive Pub/Sub Architecture**: Mutating actions on the central database dispatch a custom `pharma:data-updated` event. Widgets, charts, lists, and header badges listen to this event to repaint themselves reactively.
4.  **DocumentFragment Batch Rendering**: Dynamic lists, tables, and message cards are compiled in memory using `DocumentFragment` objects before appending to the active viewport, avoiding page layout reflows and micro-stutters.
5.  **Input Debouncing**: Search bars query the database with a 200ms debounce delay, ensuring the UI remains highly responsive during rapid keyboard entries.
6.  **State Persistence**: System configurations, catalog lists, and billing history are automatically marshalled and unmarshalled from `localStorage` on database update events.

---

## 🚀 Getting Started

No build tools, compilation steps, or server dependencies are required to run the dashboard prototype. 

1. Clone this repository locally.
2. Open [index.html](file:///index.html) in any modern web browser.
3. Interact with the sidebar dashboard modules to log POS sales, run package scans, apply expiry markdowns, or chat with the AI business analyst.



