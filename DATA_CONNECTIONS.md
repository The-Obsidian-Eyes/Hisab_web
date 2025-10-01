# 📊 Data Connections Between 6 Main Sections

## Overview of 6 Main Sections
1. **💰 Expenses** - Track business costs and expenses
2. **👥 Members & Equities** - Manage team members and their equity shares
3. **📈 Sales** - Record sales transactions and revenue
4. **🛒 Purchases** - Track inventory purchases and supplies
5. **🏢 Assets** - Manage business assets and valuations
6. **💎 Profit & Income** - Track business profits and income sources

---

## 🔗 Current Data Connections

### 1️⃣ **Members & Equities → Channel Dashboard**
**Connection Type**: Direct Calculation
- **Initial Investment** = Sum of entries where `equityType === 'initial_investment'`
- **Current Balance** = Sum of ALL member entries (total equity)
- **Business Profit/Loss** = Current Balance - Initial Investment

**Data Fields Used:**
```javascript
memberName          // Member's full name
memberEmail         // Member's email address
memberPhone         // Member's contact number
memberAddress       // Member's address
equityPercentage    // Percentage of ownership
investmentAmount    // Amount invested (same as 'amount')
amount              // Total investment amount
equityType          // 'initial_investment', 'additional_capital', 'sweat_equity', 'reinvestment', 'other'
isFounder           // Boolean - founding member status
joinDate            // Date member joined
votingRights        // Boolean - has voting rights
```

---

## 🔄 Recommended Data Connections (To Be Implemented)

### 2️⃣ **Sales → Profit & Income**
**Purpose**: Calculate Gross Profit and Net Revenue
**Suggested Connections:**
- Total Sales Amount → Gross Revenue in Profit section
- Sales - Cost of Goods Sold → Gross Profit

**Shared Data Fields:**
```javascript
amount              // Transaction amount (revenue)
date                // Transaction date
customerName        // Customer information
productService      // Product/service sold
quantity            // Items sold
unitPrice           // Price per unit
paymentMethod       // Payment received via
status              // 'completed', 'pending', 'refunded'
```

---

### 3️⃣ **Purchases → Expenses**
**Purpose**: Track Cost of Goods Sold (COGS) and Operating Expenses
**Suggested Connections:**
- Raw Materials Purchases → COGS
- Equipment/Supplies Purchases → Operating Expenses
- Purchase Total → Total Business Costs

**Shared Data Fields:**
```javascript
amount              // Purchase amount (cost)
date                // Purchase date
supplierName        // Supplier information
supplierEmail       // Supplier contact
itemName            // Item/service purchased
purchaseCategory    // 'raw_materials', 'inventory', 'equipment', 'supplies', 'services', 'other'
quantity            // Items purchased
unitPrice           // Cost per unit
paymentMethod       // Payment method used
status              // Transaction status
```

---

### 4️⃣ **Sales + Purchases → Profit & Income**
**Purpose**: Calculate Net Profit
**Formula Connection:**
```
Net Profit = Sales - Purchases - Expenses + Other Income
Gross Profit = Sales - Purchases (COGS only)
Operating Profit = Gross Profit - Expenses
```

**Data Flow:**
```javascript
// From Sales
totalSales          // Total revenue from sales section

// From Purchases
totalPurchases      // Total cost from purchases section (COGS)

// From Expenses
totalExpenses       // Total operating expenses

// Calculate in Profit Section
grossProfit = totalSales - totalPurchases
netProfit = grossProfit - totalExpenses
```

---

### 5️⃣ **Assets → Balance Sheet Calculation**
**Purpose**: Track Total Business Worth
**Suggested Connections:**
- Current Assets Value → Business Valuation
- Asset Depreciation → Expense Calculation
- Net Assets → Owner's Equity

**Asset Data Fields:**
```javascript
assetName           // Name of the asset
assetType           // 'equipment', 'furniture', 'vehicle', 'property', 'technology', 'inventory', 'cash', 'investment', 'other'
currentValue        // Current market value
amount              // Original purchase price
purchaseDate        // When asset was acquired
depreciationRate    // Annual depreciation percentage (0-100)
depreciatedValue    // Calculated: currentValue - (amount * depreciationRate * yearsOwned)
```

**Calculation Connection:**
```
Total Assets = Sum of all currentValue
Net Assets = Total Assets - Liabilities (if tracked)
Business Worth = Net Assets + Owner's Equity (from Members)
```

---

### 6️⃣ **Expenses → Profit & Income**
**Purpose**: Calculate Operating Costs and Net Profit
**Suggested Connections:**
- Total Expenses → Operating Costs
- Expense Categories → Cost Breakdown
- Monthly Expenses → Profit Margin Analysis

**Expense Data Fields:**
```javascript
amount              // Expense amount
date                // Expense date
title               // Expense title/name
description         // Expense details
expenseCategory     // 'office_rent', 'utilities', 'supplies', 'marketing', 'travel', 'meals', 'software', 'equipment', 'other'
paymentMethod       // Payment method
status              // Transaction status
```

---

### 7️⃣ **All Sections → Channel Dashboard**
**Purpose**: Complete Financial Overview
**Comprehensive Dashboard Metrics:**

```javascript
// Revenue Metrics (from Sales + Profit)
totalRevenue        = Sales.sum(amount) + Profit.sum(amount)
grossRevenue        = Sales.sum(amount)
otherIncome         = Profit.sum(amount)

// Cost Metrics (from Purchases + Expenses)
totalCosts          = Purchases.sum(amount) + Expenses.sum(amount)
costOfGoodsSold     = Purchases.filter(category='raw_materials').sum(amount)
operatingExpenses   = Expenses.sum(amount) + Purchases.filter(category!='raw_materials').sum(amount)

// Profit Metrics
grossProfit         = totalRevenue - costOfGoodsSold
operatingProfit     = grossProfit - operatingExpenses
netProfit           = operatingProfit (before tax and distributions)

// Balance Sheet Metrics
totalAssets         = Assets.sum(currentValue)
totalEquity         = Members.sum(amount)
businessWorth       = totalAssets + netProfit

// Performance Metrics
profitMargin        = (netProfit / totalRevenue) * 100
returnOnInvestment  = (netProfit / totalEquity) * 100
burnRate            = operatingExpenses / months
```

---

## 📝 Common Data Fields Across All Sections

### Core Fields (Present in ALL sections):
```javascript
_id                 // Unique MongoDB ID
section             // Reference to Section
channel             // Reference to Channel
createdBy           // User who created the entry
title               // Entry title
description         // Entry description
amount              // Monetary amount
date                // Transaction/entry date
entryType           // 'expense', 'member_equity', 'sale', 'purchase', 'asset', 'profit'
paymentMethod       // 'cash', 'bank_transfer', 'credit_card', 'debit_card', 'cheque', 'online', 'other'
status              // 'pending', 'completed', 'cancelled', 'refunded'
tags                // Array of tags for organization
attachments         // Files (receipts, invoices, etc.)
isActive            // Boolean - soft delete flag
createdAt           // Auto timestamp
updatedAt           // Auto timestamp
```

---

## 🎯 Implementation Priority for Data Connections

### ✅ **Already Implemented:**
1. Members & Equities → Channel Dashboard (Initial Investment, Current Balance, Profit/Loss)

### 🔥 **High Priority - Should Implement Next:**
2. **Sales → Profit & Income** (Calculate Gross Revenue)
3. **Expenses → Profit & Income** (Calculate Operating Costs)
4. **Sales + Expenses → Net Profit Calculation**

### 🟡 **Medium Priority:**
5. **Purchases → Expenses** (COGS tracking)
6. **Assets → Balance Sheet** (Business valuation)
7. **All Sections → Comprehensive Dashboard**

### 🟢 **Low Priority - Advanced Features:**
8. Real-time profit margin calculations
9. Cash flow projections
10. Tax liability tracking
11. Member profit distribution calculations

---

## 📊 Recommended Dashboard Metrics to Display

### Financial Summary Cards:
```javascript
1. Total Revenue        // Sales + Profit sections
2. Total Costs          // Purchases + Expenses sections
3. Net Profit           // Revenue - Costs
4. Total Assets         // Assets section sum
5. Total Equity         // Members section sum
6. Business Worth       // Assets + Equity + Net Profit
7. Profit Margin        // (Net Profit / Revenue) * 100
8. ROI                  // (Net Profit / Equity) * 100
9. Monthly Burn Rate    // Average monthly expenses
10. Break-even Point    // When will profit cover investment
```

---

## 🔧 Technical Implementation Notes

### For Automatic Calculations:
1. **Create aggregation pipeline** to sum amounts by section type
2. **Use localStorage events** for real-time updates (already implemented for Members)
3. **Create a centralized calculation service** on backend
4. **Cache calculated values** to reduce API calls
5. **Refresh calculations** when any section entry is created/updated/deleted

### API Endpoints Needed:
```javascript
GET /api/financial/summary/:channelId
// Returns complete financial summary with all calculations

GET /api/financial/profit-loss/:channelId
// Returns P&L statement (Revenue - Costs = Profit)

GET /api/financial/balance-sheet/:channelId
// Returns Assets, Liabilities, Equity

GET /api/financial/cash-flow/:channelId
// Returns cash inflow/outflow analysis

GET /api/financial/metrics/:channelId
// Returns performance metrics (margins, ROI, etc.)
```

---

## 💡 Usage Guidelines

### When adding a new entry:
1. **Sales Entry** → Updates: Gross Revenue, Net Profit
2. **Purchase Entry** → Updates: COGS, Total Costs, Net Profit
3. **Expense Entry** → Updates: Operating Costs, Net Profit
4. **Member Entry** → Updates: Total Equity, Investment amounts
5. **Asset Entry** → Updates: Total Assets, Business Worth
6. **Profit Entry** → Updates: Other Income, Net Profit

### For accurate calculations:
- Always set correct `entryType` and category fields
- Use appropriate `date` for time-based analysis
- Mark entries as `completed` status when finalized
- Tag entries properly for better filtering
- Link related entries using `relatedEntries` field

---

## 📚 Example Data Flow

### Scenario: Record a Product Sale

```javascript
// 1. Create Sale Entry (Sales Section)
{
  entryType: 'sale',
  amount: 1000,
  customerName: 'John Doe',
  productService: 'Premium Widget',
  quantity: 2,
  unitPrice: 500,
  status: 'completed'
}

// 2. Automatically Updates:
- totalRevenue += 1000
- grossProfit += 1000 (if no COGS)
- netProfit += 1000 (if no expenses)

// 3. If there was a Purchase for this product:
Purchase Entry → amount: 400 (COGS)
- grossProfit = 1000 - 400 = 600

// 4. If there were Expenses:
Expense Entry → amount: 100 (shipping)
- netProfit = 600 - 100 = 500

// 5. Final Dashboard Shows:
Revenue: $1,000
Costs: $500 (400 purchase + 100 expense)
Profit: $500
```

---

## 🎓 Key Takeaways

1. **All sections share common fields**: amount, date, description, status
2. **Financial calculations need data from multiple sections**
3. **Current implementation**: Only Members → Dashboard is connected
4. **Next steps**: Connect Sales, Purchases, Expenses for profit calculations
5. **Real-time updates**: Use localStorage events + custom events for sync
6. **Backend aggregation**: Efficient calculation using MongoDB pipelines

---

*This document provides a complete map of data connections in your Hisab accounting system. Use it as a reference when implementing new features or understanding data flow.*
