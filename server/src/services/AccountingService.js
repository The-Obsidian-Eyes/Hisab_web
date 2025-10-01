const mongoose = require('mongoose');
const BusinessEntry = require('../models/BusinessEntry');
const Section = require('../models/Section');

/**
 * Centralized Accounting Service
 * Handles all financial calculations and connections between sections
 */
class AccountingService {
  
  /**
   * Get comprehensive financial summary for a channel
   * Connects data from all 6 main sections
   */
  static async getChannelFinancialSummary(channelId, periodStart = null, periodEnd = null) {
    try {
      const dateFilter = {};
      if (periodStart) dateFilter.$gte = new Date(periodStart);
      if (periodEnd) dateFilter.$lte = new Date(periodEnd);
      
      const query = {
        channel: new mongoose.Types.ObjectId(channelId),
        isActive: true,
        ...(Object.keys(dateFilter).length > 0 && { date: dateFilter })
      };

      // Fetch all entries for the channel
      const entries = await BusinessEntry.find(query).lean();

      // Calculate metrics by section
      const members = await this.calculateMembersMetrics(entries.filter(e => e.entryType === 'member_equity'));
      const sales = await this.calculateSalesMetrics(entries.filter(e => e.entryType === 'sale'));
      const expenses = await this.calculateExpensesMetrics(entries.filter(e => e.entryType === 'expense'));
      const purchases = await this.calculatePurchasesMetrics(entries.filter(e => e.entryType === 'purchase'));
      const assets = await this.calculateAssetsMetrics(entries.filter(e => e.entryType === 'asset'));
      const profits = await this.calculateProfitsMetrics(entries.filter(e => e.entryType === 'profit'));

      // Calculate comprehensive financial position
      const financialPosition = await this.calculateFinancialPosition(
        members, sales, expenses, purchases, assets, profits
      );

      return {
        period: {
          start: periodStart,
          end: periodEnd,
          isAllTime: !periodStart && !periodEnd
        },
        sections: {
          members,
          sales,
          expenses,
          purchases,
          assets,
          profits
        },
        financialPosition,
        calculatedAt: new Date()
      };
    } catch (error) {
      console.error('Error calculating channel financial summary:', error);
      throw error;
    }
  }

  /**
   * Calculate Members & Equities metrics
   */
  static async calculateMembersMetrics(memberEntries) {
    const totalMembers = new Set(memberEntries.map(e => e.memberName)).size;
    
    const initialInvestment = memberEntries
      .filter(e => e.equityType === 'initial_investment' || !e.equityType)
      .reduce((sum, e) => sum + (e.amount || 0), 0);
    
    const currentBalance = memberEntries.reduce((sum, e) => sum + (e.amount || 0), 0);
    
    const additionalCapital = memberEntries
      .filter(e => e.equityType === 'additional_capital')
      .reduce((sum, e) => sum + (e.amount || 0), 0);
    
    const founders = memberEntries.filter(e => e.isFounder);
    const totalEquityPercentage = memberEntries.reduce((sum, e) => sum + (e.equityPercentage || 0), 0);

    // Calculate equity distribution
    const equityDistribution = {};
    memberEntries.forEach(entry => {
      const name = entry.memberName;
      if (!equityDistribution[name]) {
        equityDistribution[name] = {
          totalInvestment: 0,
          equityPercentage: entry.equityPercentage || 0,
          isFounder: entry.isFounder || false,
          votingRights: entry.votingRights !== false
        };
      }
      equityDistribution[name].totalInvestment += entry.amount || 0;
    });

    return {
      totalMembers,
      founders: founders.length,
      initialInvestment,
      currentBalance,
      additionalCapital,
      profitLoss: currentBalance - initialInvestment,
      totalEquityPercentage,
      equityDistribution,
      recordCount: memberEntries.length
    };
  }

  /**
   * Calculate Sales metrics
   */
  static async calculateSalesMetrics(salesEntries) {
    const completedSales = salesEntries.filter(e => e.status === 'completed');
    
    const grossRevenue = completedSales.reduce((sum, e) => sum + (e.amount || 0), 0);
    const totalQuantity = completedSales.reduce((sum, e) => sum + (e.quantity || 1), 0);
    const averageOrderValue = completedSales.length > 0 ? grossRevenue / completedSales.length : 0;
    
    // Top customers
    const customerRevenue = {};
    completedSales.forEach(entry => {
      const customer = entry.customerName || 'Unknown';
      customerRevenue[customer] = (customerRevenue[customer] || 0) + (entry.amount || 0);
    });
    
    const topCustomers = Object.entries(customerRevenue)
      .map(([name, revenue]) => ({ name, revenue }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    // Product/Service breakdown
    const productRevenue = {};
    completedSales.forEach(entry => {
      const product = entry.productService || 'Unknown';
      productRevenue[product] = (productRevenue[product] || 0) + (entry.amount || 0);
    });

    return {
      grossRevenue,
      totalTransactions: completedSales.length,
      totalQuantity,
      averageOrderValue,
      topCustomers,
      productBreakdown: productRevenue,
      recordCount: salesEntries.length
    };
  }

  /**
   * Calculate Expenses metrics
   */
  static async calculateExpensesMetrics(expenseEntries) {
    const completedExpenses = expenseEntries.filter(e => e.status === 'completed');
    
    const totalExpenses = completedExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    
    // Category breakdown
    const categoryBreakdown = {};
    completedExpenses.forEach(entry => {
      const category = entry.expenseCategory || 'other';
      categoryBreakdown[category] = (categoryBreakdown[category] || 0) + (entry.amount || 0);
    });
    
    const topCategories = Object.entries(categoryBreakdown)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);

    const averageExpense = completedExpenses.length > 0 ? totalExpenses / completedExpenses.length : 0;

    return {
      totalExpenses,
      operatingCosts: totalExpenses, // Same as total for now
      categoryBreakdown,
      topCategories,
      averageExpense,
      recordCount: expenseEntries.length
    };
  }

  /**
   * Calculate Purchases metrics (COGS)
   */
  static async calculatePurchasesMetrics(purchaseEntries) {
    const completedPurchases = purchaseEntries.filter(e => e.status === 'completed');
    
    const totalPurchases = completedPurchases.reduce((sum, e) => sum + (e.amount || 0), 0);
    const totalQuantity = completedPurchases.reduce((sum, e) => sum + (e.quantity || 1), 0);
    
    // Calculate COGS (Cost of Goods Sold) - raw materials and inventory
    const cogs = completedPurchases
      .filter(e => e.purchaseCategory === 'raw_materials' || e.purchaseCategory === 'inventory')
      .reduce((sum, e) => sum + (e.amount || 0), 0);
    
    // Category breakdown
    const categoryBreakdown = {};
    completedPurchases.forEach(entry => {
      const category = entry.purchaseCategory || 'other';
      categoryBreakdown[category] = (categoryBreakdown[category] || 0) + (entry.amount || 0);
    });
    
    // Top suppliers
    const supplierSpending = {};
    completedPurchases.forEach(entry => {
      const supplier = entry.supplierName || 'Unknown';
      supplierSpending[supplier] = (supplierSpending[supplier] || 0) + (entry.amount || 0);
    });
    
    const topSuppliers = Object.entries(supplierSpending)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);

    return {
      totalPurchases,
      cogs, // Cost of Goods Sold
      totalQuantity,
      categoryBreakdown,
      topSuppliers,
      recordCount: purchaseEntries.length
    };
  }

  /**
   * Calculate Assets metrics
   */
  static async calculateAssetsMetrics(assetEntries) {
    const activeAssets = assetEntries.filter(e => e.status === 'completed');
    
    const totalAssetValue = activeAssets.reduce((sum, e) => sum + (e.currentValue || e.amount || 0), 0);
    const totalPurchasePrice = activeAssets.reduce((sum, e) => sum + (e.amount || 0), 0);
    
    // Calculate depreciation
    let totalDepreciation = 0;
    activeAssets.forEach(asset => {
      if (asset.depreciationRate && asset.purchaseDate) {
        const yearsOwned = (Date.now() - new Date(asset.purchaseDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000);
        const depreciation = (asset.amount * asset.depreciationRate / 100) * yearsOwned;
        totalDepreciation += depreciation;
      }
    });
    
    const netAssetValue = totalPurchasePrice - totalDepreciation;
    
    // Asset type breakdown
    const typeBreakdown = {};
    activeAssets.forEach(entry => {
      const type = entry.assetType || 'other';
      typeBreakdown[type] = (typeBreakdown[type] || 0) + (entry.currentValue || entry.amount || 0);
    });

    return {
      totalAssetValue,
      totalPurchasePrice,
      totalDepreciation,
      netAssetValue,
      typeBreakdown,
      assetCount: activeAssets.length,
      recordCount: assetEntries.length
    };
  }

  /**
   * Calculate Profit & Income metrics
   */
  static async calculateProfitsMetrics(profitEntries) {
    const completedProfits = profitEntries.filter(e => e.status === 'completed');
    
    const totalOtherIncome = completedProfits.reduce((sum, e) => sum + (e.amount || 0), 0);
    
    // Type breakdown
    const typeBreakdown = {};
    completedProfits.forEach(entry => {
      const type = entry.profitType || 'other';
      typeBreakdown[type] = (typeBreakdown[type] || 0) + (entry.amount || 0);
    });

    return {
      totalOtherIncome,
      typeBreakdown,
      recordCount: profitEntries.length
    };
  }

  /**
   * Calculate comprehensive financial position
   * Connects all sections together
   */
  static async calculateFinancialPosition(members, sales, expenses, purchases, assets, profits) {
    // Revenue calculation
    const grossRevenue = sales.grossRevenue || 0;
    const otherIncome = profits.totalOtherIncome || 0;
    const totalRevenue = grossRevenue + otherIncome;

    // Costs calculation
    const cogs = purchases.cogs || 0;
    const operatingExpenses = expenses.totalExpenses || 0;
    const totalCosts = cogs + operatingExpenses;

    // Profit calculations
    const grossProfit = grossRevenue - cogs;
    const operatingProfit = grossProfit - operatingExpenses;
    const netProfit = operatingProfit + otherIncome;

    // Performance metrics
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
    const roi = members.initialInvestment > 0 ? (netProfit / members.initialInvestment) * 100 : 0;
    const grossMargin = grossRevenue > 0 ? (grossProfit / grossRevenue) * 100 : 0;

    // Balance sheet items
    const totalAssets = assets.netAssetValue || 0;
    const totalEquity = members.currentBalance || 0;
    const businessWorth = totalAssets + netProfit;

    // Cash flow (simplified)
    const cashInflow = totalRevenue;
    const cashOutflow = totalCosts;
    const netCashFlow = cashInflow - cashOutflow;

    return {
      revenue: {
        gross: grossRevenue,
        other: otherIncome,
        total: totalRevenue
      },
      costs: {
        cogs,
        operating: operatingExpenses,
        total: totalCosts
      },
      profit: {
        gross: grossProfit,
        operating: operatingProfit,
        net: netProfit
      },
      margins: {
        profit: profitMargin,
        gross: grossMargin
      },
      performance: {
        roi,
        profitMargin
      },
      balanceSheet: {
        assets: totalAssets,
        equity: totalEquity,
        worth: businessWorth
      },
      cashFlow: {
        inflow: cashInflow,
        outflow: cashOutflow,
        net: netCashFlow
      }
    };
  }

  /**
   * Calculate member profit distribution
   */
  static async calculateMemberDistributions(channelId, distributableProfit, retainedEarningsRate = 0.2) {
    const memberEntries = await BusinessEntry.find({
      channel: new mongoose.Types.ObjectId(channelId),
      entryType: 'member_equity',
      isActive: true
    }).lean();

    const equityByMember = {};
    let totalEquity = 0;

    memberEntries.forEach(entry => {
      const name = entry.memberName;
      const equity = entry.equityPercentage || 0;
      
      if (!equityByMember[name]) {
        equityByMember[name] = {
          memberName: name,
          equityPercentage: equity,
          totalInvestment: 0,
          isFounder: entry.isFounder || false
        };
      }
      equityByMember[name].totalInvestment += entry.amount || 0;
      totalEquity += equity;
    });

    // Adjust if equity percentages don't sum to 100
    const equityAdjustmentFactor = totalEquity > 0 ? 100 / totalEquity : 0;

    // Calculate distributions
    const retainedEarnings = distributableProfit * retainedEarningsRate;
    const distributionPool = distributableProfit - retainedEarnings;

    const distributions = Object.values(equityByMember).map(member => {
      const adjustedEquity = member.equityPercentage * equityAdjustmentFactor;
      const distribution = (distributionPool * adjustedEquity) / 100;
      
      return {
        ...member,
        adjustedEquityPercentage: adjustedEquity,
        distribution,
        roi: member.totalInvestment > 0 ? (distribution / member.totalInvestment) * 100 : 0
      };
    });

    return {
      distributableProfit,
      retainedEarnings,
      retainedEarningsRate,
      distributionPool,
      totalEquity: 100,
      distributions
    };
  }

  /**
   * Get monthly trend data for charts
   */
  static async getMonthlyTrends(channelId, months = 6) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(endDate.getMonth() - months);

    const entries = await BusinessEntry.find({
      channel: new mongoose.Types.ObjectId(channelId),
      isActive: true,
      status: 'completed',
      date: { $gte: startDate, $lte: endDate }
    }).lean();

    // Group by month
    const monthlyData = {};
    
    entries.forEach(entry => {
      const monthKey = new Date(entry.date).toISOString().substring(0, 7); // YYYY-MM
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = {
          sales: 0,
          expenses: 0,
          purchases: 0,
          assets: 0,
          profit: 0,
          members: 0
        };
      }
      
      const amount = entry.amount || 0;
      
      switch (entry.entryType) {
        case 'sale':
          monthlyData[monthKey].sales += amount;
          break;
        case 'expense':
          monthlyData[monthKey].expenses += amount;
          break;
        case 'purchase':
          monthlyData[monthKey].purchases += amount;
          break;
        case 'asset':
          monthlyData[monthKey].assets += amount;
          break;
        case 'profit':
          monthlyData[monthKey].profit += amount;
          break;
        case 'member_equity':
          monthlyData[monthKey].members += amount;
          break;
      }
    });

    // Calculate monthly profit/loss
    const trends = Object.keys(monthlyData).sort().map(month => {
      const data = monthlyData[month];
      const revenue = data.sales + data.profit;
      const costs = data.expenses + data.purchases;
      const netProfit = revenue - costs;
      
      return {
        month,
        sales: data.sales,
        expenses: data.expenses,
        purchases: data.purchases,
        revenue,
        costs,
        netProfit,
        grossProfit: data.sales - data.purchases
      };
    });

    return trends;
  }
}

module.exports = AccountingService;
