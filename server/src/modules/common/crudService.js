// Generic DB layer: har query mein orgId lagta hai (tenant isolation yahin se). Module apna Model dekar ise bana leta hai.

import { AppError } from '../../utils/AppError.js';
import { getPagination } from '../../utils/pagination.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// options.searchFields: ?search= in fields mein dhoondhta hai.
// options.buildFilter(query): module ke apne filters (jaise products ka lowStock).
// options.searchById: true = ?search= se record ki id ka koi bhi hissa bhi match hota hai (UI mein '#A1B2C3' jaisa chhota number dikhta hai,
// jo id ke aakhri 6 akshar hain). '#' ho to hata dete hain, hex ke ilawa kuch likho to koi record nahi milta.
// options.populate: [[path, 'fields'], ...] list/get ke jawab mein id ki jagah naam wagera bhar deta hai (jaise sale ka customer).
export function createCrudService(Model, options = {}) {
  const withPopulate = (query) => (options.populate ?? []).reduce((q, [path, select]) => q.populate(path, select), query);
  return {
    async list(orgId, query) {
      const { page, limit, skip } = getPagination(query);
      const filter = { orgId, ...(options.buildFilter?.(query) ?? {}) };
      if (query.search && options.searchById) {
        const idPart = query.search.replace(/^#/, '').trim();
        if (idPart) {
          filter.$and = [
            ...(filter.$and ?? []),
            { $expr: { $regexMatch: { input: { $toString: '$_id' }, regex: escapeRegex(idPart), options: 'i' } } },
          ];
        }
      }
      if (query.search && options.searchFields?.length) {
        const pattern = new RegExp(escapeRegex(query.search), 'i');
        filter.$or = options.searchFields.map((field) => ({ [field]: pattern }));
      }
      const [data, total] = await Promise.all([
        withPopulate(Model.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)).lean(),
        Model.countDocuments(filter),
      ]);
      return { data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
    },
    async get(orgId, id) {
      const item = await withPopulate(Model.findOne({ _id: id, orgId })).lean();
      if (!item) throw new AppError(404, 'Record not found');
      return item;
    },
    create(orgId, data) {
      return Model.create({ ...data, orgId });
    },
    async update(orgId, id, data) {
      const item = await Model.findOneAndUpdate(
        { _id: id, orgId },
        { $set: data },
        { new: true, runValidators: true },
      ).lean();
      if (!item) throw new AppError(404, 'Record not found');
      return item;
    },
    async remove(orgId, id) {
      const item = await Model.findOneAndDelete({ _id: id, orgId }).lean();
      if (!item) throw new AppError(404, 'Record not found');
      return item;
    },
  };
}
