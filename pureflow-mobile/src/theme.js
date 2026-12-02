// PureFlow design tokens. The admin dashboard will reuse the same values.
export const colors = {
  navy: '#0B2545',
  navyLight: '#13315C',
  teal: '#0EA5A4',
  tealDark: '#0B7F7E',
  tealSoft: '#E1F5F4',
  white: '#FFFFFF',
  bg: '#F3F6F9',
  line: '#E3E9EF',
  text: '#0B2545',
  muted: '#64748B',
  faint: '#94A3B8',
  success: '#16A34A',
  successSoft: '#DCFCE7',
  warn: '#D97706',
  warnSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  info: '#2563EB',
  infoSoft: '#DBEAFE',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
};

export const type = {
  h1: { fontFamily: fonts.extrabold, fontSize: 28, lineHeight: 34, color: colors.navy },
  h2: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, color: colors.navy },
  h3: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, color: colors.navy },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: colors.text },
  small: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: colors.muted },
};

export const shadow = {
  card: { shadowColor: '#0B2545', shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
  lift: { shadowColor: '#0B2545', shadowOpacity: 0.14, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 8 },
};

export const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');

export const payLabel = (o) =>
  o.paymentMethod === 'online_demo' ? 'Online payment (demo' + (o.paymentStatus === 'paid_demo' ? ', paid)' : ')') : 'Cash on delivery';

export const toDate = (t) => (t?.toDate ? t.toDate() : t ? new Date(t) : null);
export const fmtDate = (t) => {
  const d = toDate(t);
  return d && !isNaN(d) ? d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Just now';
};
