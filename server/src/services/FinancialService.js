const mongoose = require('mongoose');
const Entry = require('../models/Entry');
const MemberEnhanced = require('../models/MemberEnhanced');

// Alias for compatibility
const Member = MemberEnhanced;

/**
 * Core Business Logic Service for Hisab Accounting App
 * Implements all financial calculations and business rules
 */
class FinancialService {
  
  /**
   * FINANCIAL CALCULATIONS (AppState Provider)
   */
  
  // Revenue calculations
  static async getTotalSales(channelId) {
    return await Entry.getTotalByType(channelId, 'sale');
  }
  
  static async getTotalPurchases(channelId) {
    return await Entry.getTotalByType(channelId, 'purchase');
  }
  
  static async getTotalExpenses(channelId) {
    return await Entry.getTotalByType(channelId, 'expense');
  }
  
  static async getTotalAssets(channelId) {
    return await Entry.getTotalByType(channelId, 'asset');
  }
  
  static async getTotalInterest(channelId) {
    return await Entry.getTotalByType(channelId, 'interest');
  }
  
  static async getTotalEquityContributions(channelId) {
    return await Entry.getTotalByType(channelId, 'equity');
  }
  
  // Core profit calculations
  static async getGrossProfit(channelId) {
    const sales = await this.getTotalSales(channelId);
    const purchases = await this.getTotalPurchases(channelId);
    return sales - purchases;
  }
  
  static async getNetProfitBeforeSharing(channelId) {
    const grossProfit = await this.getGrossProfit(channelId);
    const expenses = await this.getTotalExpenses(channelId);
    const interest = await this.getTotalInterest(channelId);
    return grossProfit - expenses + interest;
  }
  
  static async getTotalProfitLoss(channelId, distributedProfits = 0) {
    const netProfit = await this.getNetProfitBeforeSharing(channelId);
    return netProfit - distributedProfits;
  }
  
  // Cash management
  static async getCashBalance(channelId) {
    const sales = await this.getTotalSales(channelId);
    const interest = await this.getTotalInterest(channelId);
    const purchases = await this.getTotalPurchases(channelId);
    const expenses = await this.getTotalExpenses(channelId);
    const assets = await this.getTotalAssets(channelId);
    const distributedEquity = await this.getTotalEquityContributions(channelId);
    
    return sales + interest - purchases - expenses - assets - distributedEquity;
  }
  
  // Performance metrics
  static async getROI(channelId) {
    const profitLoss = await this.getTotalProfitLoss(channelId);
    const totalEffectiveEquity = await this.getTotalEffectiveEquity(channelId);
    
    if (totalEffectiveEquity === 0) return 0;
    return (profitLoss / totalEffectiveEquity) * 100;
  }
  
  /**
   * EQUITY MANAGEMENT
   */
  
  static async getTotalBaseEquity(channelId) {
    return await Member.getChannelTotalBaseEquity(channelId);
  }
  
  static async getTotalEffectiveEquity(channelId) {
    const baseEquity = await this.getTotalBaseEquity(channelId);
    const equityContributions = await this.getTotalEquityContributions(channelId);
    const profitLoss = await this.getTotalProfitLoss(channelId);
    return baseEquity + equityContributions + profitLoss;
  }
  
  /**
   * MEMBER EQUITY MANAGEMENT
   */
  
  static async getMemberBaseEquity(memberId, channelId) {
    const member = await Member.findOne({ id: memberId, channel: new mongoose.Types.ObjectId(channelId) });
    if (!member) return 0;
    return await member.getMemberBaseEquity();
  }
  
  static async getMemberEffectiveEquity(memberId, channelId) {
    const member = await Member.findOne({ id: memberId, channel: new mongoose.Types.ObjectId(channelId) });
    if (!member) return 0;
    return await member.getMemberEffectiveEquity();
  }
  
  static async getMemberEquityPercentage(memberId, channelId) {
    const member = await Member.findOne({ id: memberId, channel: new mongoose.Types.ObjectId(channelId) });
    if (!member) return 0;
    return await member.getMemberEquityPercentage();
  }
  
  static async getMemberProfitShare(memberId, channelId) {
    const member = await Member.findOne({ id: memberId, channel: new mongoose.Types.ObjectId(channelId) });
    if (!member) return 0;
    return await member.getMemberProfitShare();
  }
  
  /**
   * COMPREHENSIVE FINANCIAL DASHBOARD
   */
  
  static async getFinancialSummary(channelId) {
    const [
      cashBalance,
      totalEffectiveEquity,
      netProfitLoss,
      roi,
      grossProfit,
      totalAssets,
      totalSales,
      totalPurchases,
      totalExpenses,
      totalInterest
    ] = await Promise.all([
      this.getCashBalance(channelId),
      this.getTotalEffectiveEquity(channelId),
      this.getTotalProfitLoss(channelId),
      this.getROI(channelId),
      this.getGrossProfit(channelId),
      this.getTotalAssets(channelId),
      this.getTotalSales(channelId),
      this.getTotalPurchases(channelId),
      this.getTotalExpenses(channelId),
      this.getTotalInterest(channelId)
    ]);
    
    return {
      // Dashboard primary metrics
      cashBalance,
      totalEffectiveEquity,
      netProfitLoss,
      roi,
      grossProfit,
      totalAssets,
      
      // Detailed breakdown
      totalSales,
      totalPurchases,
      totalExpenses,
      totalInterest,
      
      // Calculated metrics
      netProfitBeforeSharing: await this.getNetProfitBeforeSharing(channelId),
      totalBaseEquity: await this.getTotalBaseEquity(channelId),
      totalEquityContributions: await this.getTotalEquityContributions(channelId)
    };
  }
  
  /**
   * MEMBER MANAGEMENT FUNCTIONS
   */
  
  static async addMember(channelId, name, phone, baseEquity, createdBy, additionalData = {}) {
    const memberData = {
      name,
      phone,
      baseEquity,
      channel: new mongoose.Types.ObjectId(channelId),
      createdBy,
      ...additionalData
    };
    
    const member = new Member(memberData);
    await member.save();
    
    return member;
  }
  
  static async updateMember(memberId, channelId, updates) {
    const member = await MemberEnhanced.findOneAndUpdate(
      { id: memberId, channel: new mongoose.Types.ObjectId(channelId) },
      { ...updates, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );
    
    return member;
  }
  
  static async deleteMember(memberId, channelId) {
    // Validate equity before deletion
    const member = await Member.findOne({ id: memberId, channel: new mongoose.Types.ObjectId(channelId) });
    if (!member) throw new Error('Member not found');
    
    const effectiveEquity = await member.getMemberEffectiveEquity();
    if (effectiveEquity < 0) {
      throw new Error('Cannot delete member with negative equity');
    }
    
    await Member.deleteOne({ id: memberId, channel: new mongoose.Types.ObjectId(channelId) });
    return true;
  }
  
  static async getMemberEquityHistory(memberId, channelId) {
    const equityEntries = await Entry.find({
      channel: new mongoose.Types.ObjectId(channelId),
      type: 'equity',
      memberId: memberId,
      isActive: true
    }).sort({ date: -1 });
    
    return equityEntries;
  }
  
  static async getMemberFinancialSummary(memberId, channelId) {
    const member = await Member.findOne({ id: memberId, channel: new mongoose.Types.ObjectId(channelId) });
    if (!member) throw new Error('Member not found');
    
    const [
      baseEquity,
      effectiveEquity,
      equityPercentage,
      profitShare,
      equityHistory
    ] = await Promise.all([
      member.getMemberBaseEquity(),
      member.getMemberEffectiveEquity(),
      member.getMemberEquityPercentage(),
      member.getMemberProfitShare(),
      this.getMemberEquityHistory(memberId, channelId)
    ]);
    
    return {
      member: member.toObject(),
      baseEquity,
      effectiveEquity,
      equityPercentage,
      profitShare,
      equityHistory,
      totalContributions: equityHistory.reduce((sum, entry) => sum + entry.amount, 0)
    };
  }
  
  /**
   * TRANSACTION MANAGEMENT
   */
  
  static async addTransaction(channelId, type, amount, notes, createdBy, additionalData = {}) {
    const entryData = {
      type,
      amount,
      notes,
      channel: new mongoose.Types.ObjectId(channelId),
      createdBy,
      ...additionalData
    };
    
    const entry = new Entry(entryData);
    await entry.save();
    
    return entry;
  }
  
  static async updateTransaction(entryId, updates) {
    const entry = await Entry.findOneAndUpdate(
      { id: entryId },
      { ...updates, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );
    
    return entry;
  }
  
  static async deleteTransaction(entryId) {
    await Entry.findOneAndUpdate(
      { id: entryId },
      { isActive: false, updatedAt: Date.now() }
    );
    
    return true;
  }
  
  static async getTransactionsByType(channelId, type, startDate = null, endDate = null) {
    let query = { channel: new mongoose.Types.ObjectId(channelId), type, isActive: true };
    
    if (startDate && endDate) {
      query.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }
    
    return await Entry.find(query).sort({ date: -1 });
  }
  
  static async getAllTransactions(channelId, startDate = null, endDate = null) {
    let query = { channel: new mongoose.Types.ObjectId(channelId), isActive: true };
    
    if (startDate && endDate) {
      query.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }
    
    return await Entry.find(query).sort({ date: -1 });
  }
  
  /**
   * PROFIT DISTRIBUTION
   */
  
  static async calculateProfitShares(channelId) {
    const members = await Member.find({ channel: new mongoose.Types.ObjectId(channelId), isActive: true });
    const profitShares = [];
    
    for (const member of members) {
      const profitShare = await member.getMemberProfitShare();
      const equityPercentage = await member.getMemberEquityPercentage();
      
      profitShares.push({
        memberId: member.id,
        memberName: member.name,
        profitShare,
        equityPercentage
      });
    }
    
    return profitShares;
  }
  
  static async distributeProfits(channelId, createdBy) {
    const profitShares = await this.calculateProfitShares(channelId);
    const distributionEntries = [];
    
    for (const share of profitShares) {
      if (share.profitShare > 0) {
        const entry = await this.addTransaction(
          channelId,
          'equity',
          share.profitShare,
          `Profit distribution to ${share.memberName}`,
          createdBy,
          { memberId: share.memberId }
        );
        distributionEntries.push(entry);
      }
    }
    
    return distributionEntries;
  }
  
  /**
   * VALIDATION FUNCTIONS
   */
  
  static async validateEquityDistribution(channelId) {
    const members = await Member.find({ channel: new mongoose.Types.ObjectId(channelId), isActive: true });
    let totalPercentage = 0;
    
    for (const member of members) {
      const percentage = await member.getMemberEquityPercentage();
      totalPercentage += percentage;
    }
    
    return Math.abs(totalPercentage - 100) < 0.01; // Allow for small rounding errors
  }
  
  static async validateCashBalance(channelId) {
    const cashBalance = await this.getCashBalance(channelId);
    return cashBalance >= 0;
  }
  
  static async validateMemberEquity(memberId, channelId) {
    const effectiveEquity = await this.getMemberEffectiveEquity(memberId, channelId);
    return effectiveEquity >= 0;
  }
}

module.exports = FinancialService;