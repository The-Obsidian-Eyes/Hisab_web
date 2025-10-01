// Middleware to validate business logic for financial entries
const validateBusinessEntry = (req, res, next) => {
  const { entryType, amount, section } = req.body;
  
  // Ensure amount is positive
  if (amount <= 0) {
    return res.status(400).json({ 
      error: 'Amount must be greater than 0' 
    });
  }

  // Validate based on entry type
  switch (entryType) {
    case 'expense':
      // Expenses should always reduce available funds
      if (!section || !section.type || section.type !== 'expenses') {
        return res.status(400).json({ 
          error: 'Expense entries must be in an expenses section' 
        });
      }
      break;
      
    case 'sale':
      // Sales should always increase available funds
      if (!section || !section.type || section.type !== 'sales') {
        return res.status(400).json({ 
          error: 'Sale entries must be in a sales section' 
        });
      }
      break;
      
    case 'purchase':
      // Purchases should always reduce available funds (like expenses)
      if (!section || !section.type || section.type !== 'purchases') {
        return res.status(400).json({ 
          error: 'Purchase entries must be in a purchases section' 
        });
      }
      break;
      
    case 'member_equity':
      // Member equity should increase available funds (investment)
      if (!section || !section.type || section.type !== 'members') {
        return res.status(400).json({ 
          error: 'Member equity entries must be in a members section' 
        });
      }
      break;
      
    case 'profit':
      // Profit should increase available funds
      if (!section || !section.type || section.type !== 'profit') {
        return res.status(400).json({ 
          error: 'Profit entries must be in a profit section' 
        });
      }
      break;
      
    case 'asset':
      // Assets are neutral (transformation of cash to asset)
      if (!section || !section.type || section.type !== 'assets') {
        return res.status(400).json({ 
          error: 'Asset entries must be in an assets section' 
        });
      }
      break;
  }

  next();
};

module.exports = { validateBusinessEntry };