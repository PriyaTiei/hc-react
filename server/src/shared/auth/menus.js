const ALL = ['dashboard', 'ideal-plan', 'mp-budget', 'relieve-recruit', 'admin'];
exports.menusFor = u => u.type === 'Admin' ? ALL
  : (Array.isArray(u.menus) ? u.menus : ['dashboard', 'relieve-recruit']).filter(m => m !== 'admin' && ALL.includes(m));
