const express = require('express');
const router = express.Router();
const AccountingService = require('../services/AccountingService');
const auth = require('../middleware/auth');

/**
 * @route   GET /api/accounting/summary/:channelId
 * @desc    Get comprehensive financial summary connecting all 6 sections
 * @access  Private
 */
router.get('/summary/:channelId', auth, async (req, res) => {
  try {
    const { channelId } = req.params;
    const { periodStart, periodEnd } = req.query;

    const summary = await AccountingService.getChannelFinancialSummary(
      channelId,
      periodStart,
      periodEnd
    );

    res.json({
      success: true,
      data: summary
    });
  } catch (error) {
    console.error('Error fetching financial summary:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch financial summary',
      message: error.message
    });
  }
});

/**
 * @route   GET /api/accounting/distributions/:channelId
 * @desc    Calculate member profit distributions
 * @access  Private
 */
router.get('/distributions/:channelId', auth, async (req, res) => {
  try {
    const { channelId } = req.params;
    const { distributableProfit, retainedEarningsRate } = req.query;

    if (!distributableProfit) {
      return res.status(400).json({
        success: false,
        error: 'distributableProfit parameter is required'
      });
    }

    const distributions = await AccountingService.calculateMemberDistributions(
      channelId,
      parseFloat(distributableProfit),
      retainedEarningsRate ? parseFloat(retainedEarningsRate) : 0.2
    );

    res.json({
      success: true,
      data: distributions
    });
  } catch (error) {
    console.error('Error calculating distributions:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to calculate distributions',
      message: error.message
    });
  }
});

/**
 * @route   GET /api/accounting/trends/:channelId
 * @desc    Get monthly financial trends for charts
 * @access  Private
 */
router.get('/trends/:channelId', auth, async (req, res) => {
  try {
    const { channelId } = req.params;
    const { months } = req.query;

    const trends = await AccountingService.getMonthlyTrends(
      channelId,
      months ? parseInt(months) : 6
    );

    res.json({
      success: true,
      data: trends
    });
  } catch (error) {
    console.error('Error fetching trends:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch trends',
      message: error.message
    });
  }
});

/**
 * @route   GET /api/accounting/dashboard/:channelId
 * @desc    Get complete dashboard data with all KPIs
 * @access  Private
 */
router.get('/dashboard/:channelId', auth, async (req, res) => {
  try {
    const { channelId } = req.params;
    const { periodStart, periodEnd, months } = req.query;

    // Fetch all data in parallel
    const [summary, trends] = await Promise.all([
      AccountingService.getChannelFinancialSummary(channelId, periodStart, periodEnd),
      AccountingService.getMonthlyTrends(channelId, months ? parseInt(months) : 6)
    ]);

    // Prepare dashboard KPIs
    const dashboard = {
      kpis: {
        currentBalance: summary.sections.members.currentBalance,
        initialInvestment: summary.sections.members.initialInvestment,
        businessProfitLoss: summary.sections.members.profitLoss,
        totalMembers: summary.sections.members.totalMembers,
        founders: summary.sections.members.founders,
        
        grossRevenue: summary.financialPosition.revenue.gross,
        totalRevenue: summary.financialPosition.revenue.total,
        operatingCosts: summary.financialPosition.costs.operating,
        totalCosts: summary.financialPosition.costs.total,
        
        grossProfit: summary.financialPosition.profit.gross,
        operatingProfit: summary.financialPosition.profit.operating,
        netProfit: summary.financialPosition.profit.net,
        
        profitMargin: summary.financialPosition.margins.profit,
        grossMargin: summary.financialPosition.margins.gross,
        roi: summary.financialPosition.performance.roi,
        
        totalAssets: summary.financialPosition.balanceSheet.assets,
        totalEquity: summary.financialPosition.balanceSheet.equity,
        businessWorth: summary.financialPosition.balanceSheet.worth,
        
        netCashFlow: summary.financialPosition.cashFlow.net
      },
      sections: summary.sections,
      trends,
      period: summary.period,
      calculatedAt: summary.calculatedAt
    };

    res.json({
      success: true,
      data: dashboard
    });
  } catch (error) {
    console.error('Error fetching dashboard:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch dashboard',
      message: error.message
    });
  }
});

module.exports = router;
