// Organization create/get/update. createOrganization session leta hai taake register ki transaction mein chale.

import { AppError } from '../../utils/AppError.js';
import { clearSettingsCache, resolveSettings } from '../../utils/orgSettings.js';
import { Organization } from './organization.model.js';

export async function createOrganization(data, session) {
  const [organization] = await Organization.create([data], { session });
  return organization;
}

export async function getOrganization(orgId) {
  const organization = await Organization.findById(orgId).lean();
  if (!organization) throw new AppError(404, 'Organization not found');
  return { ...organization, ...resolveSettings(organization) }; // purane businesses ko default settings
}

export async function updateOrganization(orgId, data) {
  const organization = await Organization.findByIdAndUpdate(
    orgId,
    { $set: data },
    { new: true, runValidators: true },
  ).lean();
  if (!organization) throw new AppError(404, 'Organization not found');
  clearSettingsCache(orgId); // naya timezone/currency foran lage
  return { ...organization, ...resolveSettings(organization) };
}
