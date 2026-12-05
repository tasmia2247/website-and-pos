// Permission catalogue — SRS §4.1
// Codes are module.action. Sensitive actions require explicit grant and
// are flagged so UI can warn when assigning them.

export interface PermissionDef {
  code: string;
  module: string;
  action: string;
  description: string;
  sensitive?: boolean;
}

export const PERMISSIONS: PermissionDef[] = [
  // Catalogue
  { code: 'products.view',          module: 'products',   action: 'view',    description: 'View products and variants' },
  { code: 'products.create',        module: 'products',   action: 'create',  description: 'Create new products / variants' },
  { code: 'products.edit',          module: 'products',   action: 'edit',    description: 'Edit product details and pricing' },
  { code: 'products.archive',       module: 'products',   action: 'archive', description: 'Archive or delete products' },
  { code: 'categories.manage',      module: 'categories', action: 'manage',  description: 'Create, edit, delete categories' },

  // Orders
  { code: 'orders.view',            module: 'orders',     action: 'view',    description: 'View customer orders' },
  { code: 'orders.update_status',   module: 'orders',     action: 'update_status', description: 'Change order lifecycle status' },
  { code: 'orders.cancel',          module: 'orders',     action: 'cancel',  description: 'Cancel an order (releases stock)', sensitive: true },

  // Payments
  { code: 'payments.view',          module: 'payments',   action: 'view',    description: 'View payment records' },
  { code: 'payments.confirm_manual', module: 'payments',  action: 'confirm_manual', description: 'Confirm manual payments received outside the platform', sensitive: true },
  { code: 'payments.refund',        module: 'payments',   action: 'refund',  description: 'Record a refund', sensitive: true },

  // Inventory
  { code: 'inventory.view',         module: 'inventory',  action: 'view',    description: 'View inventory balances' },
  { code: 'inventory.adjust',       module: 'inventory',  action: 'adjust',  description: 'Post controlled stock adjustments', sensitive: true },

  // Purchasing
  { code: 'purchases.view',         module: 'purchases',  action: 'view',    description: 'View suppliers and POs' },
  { code: 'purchases.manage',       module: 'purchases',  action: 'manage',  description: 'Create / submit purchase orders' },
  { code: 'purchases.receive',      module: 'purchases',  action: 'receive', description: 'Post goods receipt notes (increases stock)', sensitive: true },

  // CMS
  { code: 'cms.manage',             module: 'cms',        action: 'manage',  description: 'Edit pages, banners, site settings' },

  // Reports
  { code: 'reports.view',           module: 'reports',    action: 'view',    description: 'View operational reports' },
  { code: 'reports.export',         module: 'reports',    action: 'export',  description: 'Export reports as files' },

  // RBAC
  { code: 'users.view',             module: 'users',      action: 'view',    description: 'View staff users' },
  { code: 'users.manage',           module: 'users',      action: 'manage',  description: 'Create / edit / disable staff users', sensitive: true },
  { code: 'users.manage_roles',     module: 'users',      action: 'manage_roles', description: 'Create / edit roles and grants', sensitive: true },

  // Settings
  { code: 'settings.view',          module: 'settings',   action: 'view',    description: 'View system settings' },
  { code: 'settings.manage',        module: 'settings',   action: 'manage',  description: 'Change business, delivery, WhatsApp settings', sensitive: true },
];

// System role defaults — assigned on seed. SRS §4.
export const ROLE_DEFAULTS: Record<string, string[] | 'ALL'> = {
  SUPER_ADMIN: 'ALL',
  ADMIN: [
    'products.view', 'products.create', 'products.edit', 'products.archive',
    'categories.manage',
    'orders.view', 'orders.update_status',
    'payments.view', 'payments.confirm_manual',
    'inventory.view', 'inventory.adjust',
    'purchases.view', 'purchases.manage', 'purchases.receive',
    'cms.manage',
    'reports.view', 'reports.export',
    'users.view',
    'settings.view',
  ],
  MODERATOR: [
    'products.view', 'products.edit',
    'orders.view', 'orders.update_status',
    'payments.view',
    'inventory.view',
    'cms.manage',
    'reports.view',
  ],
};
