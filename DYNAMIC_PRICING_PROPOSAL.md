# Skyprime Hospitality - Dynamic Pricing Architecture Proposal

## 1. Objective
To implement a fully dynamic pricing system where service costs adapt to real-time market values and location, while guaranteeing a strict, fixed profit margin for the business on every booking.

## 2. Core Business Logic
*   **Variable Market Cost:** The base cost of services (e.g., Meet & Greet, Lounges, Transit) will fluctuate depending on the specific location (e.g., Mumbai vs. Delhi) and current market rates.
*   **Guaranteed Profit Margin:** Regardless of how the market cost fluctuates, the final price presented to the customer will *always* include an automatic, fixed markup of **₹2,000**.
*   **Formula:** `Final Customer Price = Current Market Cost + ₹2,000 (Fixed Profit Margin)`

## 3. Proposed Admin Dashboard Interface
A new "Price Management" tab will be built into the Admin Dashboard. Instead of manually calculating and updating the final customer price, the administrator will interact with a smart, auto-calculating table:

| Location / Airport | Current Market Cost (Admin Input) | Client Profit Margin (Auto) | Final Customer Price (Auto) |
| :--- | :--- | :--- | :--- |
| Mumbai (BOM) | ₹3,500 | + ₹2,000 | **₹5,500** |
| Delhi (DEL) | ₹4,200 | + ₹2,000 | **₹6,200** |

*   **Workflow:** When the market price drops or increases, the Admin simply updates the "Current Market Cost" field. The system automatically recalculates the Final Price, guaranteeing the ₹2,000 margin is never lost due to human calculation errors.

## 4. Backend Implementation Plan
1.  **Database Updates:** Introduce new database structures to separate the `base_market_cost` from the `fixed_margin` to ensure clean financial reporting.
2.  **API Restructuring:** Update the backend pricing engine. When a customer searches for a service, the backend will dynamically fetch the market cost for that specific airport, securely inject the ₹2,000 margin, and serve the combined total to the frontend checkout.
3.  **Future-Proof Scalability:** The ₹2,000 margin will be stored as a global configuration variable. If the business decides to increase the margin to ₹2,500 or ₹3,000 in the future, it can be updated globally with a single click, instantly adjusting thousands of prices across the entire platform without manual data entry.
