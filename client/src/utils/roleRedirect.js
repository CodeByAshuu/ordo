export function getDashboardPath(role) {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'staff':
      return '/staff';
    case 'customer':
    default:
      return '/customer';
  }
}
