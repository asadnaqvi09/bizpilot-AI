import { Organization } from './organization.model.js';

export function createOrganization(data) {
  return Organization.create(data);
}

export function getOrganization(id) {
  return Organization.findById(id).lean();
}

export function updateOrganization(id, data) {
  return Organization.findByIdAndUpdate(id, data, { new: true }).lean();
}

export function deleteOrganization(id) {
  return Organization.findByIdAndDelete(id).lean();
}