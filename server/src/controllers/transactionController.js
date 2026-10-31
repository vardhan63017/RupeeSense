import * as service from '../services/transactionService.js';

function serialize(txn) {
  return {
    id: txn._id,
    type: txn.type,
    amountPaise: txn.amountPaise,
    amount: txn.amountPaise / 100,
    categoryId: txn.categoryId?._id || txn.categoryId || null,
    categoryName: txn.categoryId?.name || null,
    categoryColor: txn.categoryId?.color || null,
    incomeSource: txn.incomeSource || null,
    description: txn.description,
    paymentMethod: txn.paymentMethod,
    transactionDate: txn.transactionDate,
    source: txn.source,
    createdAt: txn.createdAt,
    updatedAt: txn.updatedAt,
  };
}

export async function list(req, res) {
  const { items, total, limit, skip } = await service.listTransactions(req.user, req.query);
  const t = await service.ledgerTotals(req.user.id);
  res.json({
    success: true,
    data: {
      total,
      limit,
      skip,
      balancePaise: t.balancePaise,
      items: items.map(serialize),
    },
  });
}

export async function create(req, res) {
  const txn = await service.createTransaction(req.user, req.body || {});
  res.status(201).json({ success: true, data: { transaction: serialize(txn) } });
}

export async function getOne(req, res) {
  const txn = await service.getTransaction(req.user, req.params.id);
  res.json({ success: true, data: { transaction: serialize(txn) } });
}

export async function update(req, res) {
  const txn = await service.updateTransaction(req.user, req.params.id, req.body || {});
  res.json({ success: true, data: { transaction: serialize(txn) } });
}

export async function remove(req, res) {
  const txn = await service.deleteTransaction(req.user, req.params.id);
  res.json({ success: true, data: { deletedId: txn._id } });
}
