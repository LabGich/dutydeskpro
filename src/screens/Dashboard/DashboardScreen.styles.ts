import { StyleSheet } from 'react-native';
import colors from '../../theme/colors';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 35,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },

  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  logo: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  logoText: {
    color: colors.white,
    fontSize: 25,
    fontWeight: '800',
  },

  brandName: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '800',
  },

  brandSubtitle: {
    color: colors.textSecondary,
    fontSize: 10,
    marginTop: 2,
  },

  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
    gap: 6,
  },

  offlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.success,
  },

  offlineText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },

  welcomeCard: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    padding: 23,
    marginBottom: 28,
  },

  welcomeEyebrow: {
    color: '#B9D8C6',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 13,
  },

  welcomeTitle: {
    color: colors.white,
    fontSize: 25,
    fontWeight: '800',
    lineHeight: 32,
    marginBottom: 10,
  },

  welcomeDescription: {
    color: '#D8E8DE',
    fontSize: 13,
    lineHeight: 21,
  },

  welcomeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 22,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#426B59',
    gap: 8,
  },

  welcomeFooterDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#8BD0A4',
  },

  welcomeFooterText: {
    color: '#D8E8DE',
    fontSize: 11,
    fontWeight: '600',
  },

  section: {
    marginBottom: 29,
  },

  sectionHeader: {
    marginBottom: 14,
  },

  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
  },

  sectionCaption: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },

  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 11,
  },

  metricCard: {
    backgroundColor: colors.surface,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 15,
    width: '48%',
    flexGrow: 1,
  },

  metricTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },

  metricIcon: {
    color: colors.primary,
    backgroundColor: colors.primaryLight,
    overflow: 'hidden',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    fontSize: 10,
    fontWeight: '800',
  },

  metricValue: {
    color: colors.primary,
    fontSize: 27,
    fontWeight: '800',
  },

  metricLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },

  metricDescription: {
    color: colors.textSecondary,
    fontSize: 10,
    marginTop: 4,
  },

  modulesContainer: {
    gap: 11,
  },

  moduleCard: {
    backgroundColor: colors.surface,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  moduleIconContainer: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  moduleIcon: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },

  moduleContent: {
    flex: 1,
  },

  moduleTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },

  moduleDescription: {
    color: colors.textSecondary,
    fontSize: 10,
    marginTop: 4,
    lineHeight: 15,
  },

  comingSoon: {
    backgroundColor: colors.muted,
    borderRadius: 7,
    paddingHorizontal: 7,
    paddingVertical: 5,
  },

  comingSoonText: {
    color: colors.textSecondary,
    fontSize: 9,
    fontWeight: '700',
  },

  footer: {
    alignItems: 'center',
    paddingTop: 10,
  },

  footerBrand: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 2,
  },

  footerText: {
    color: colors.textSecondary,
    fontSize: 10,
    marginTop: 5,
  },

  footerVersion: {
    color: colors.textSecondary,
    fontSize: 9,
    marginTop: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  modalCard: {
    width: '100%',
    maxWidth: 450,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 22,
  },

  modalEyebrow: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
    marginBottom: 9,
  },

  modalTitle: {
    color: colors.text,
    fontSize: 21,
    fontWeight: '800',
    marginBottom: 7,
  },

  modalDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 19,
    marginBottom: 20,
  },

  adminDetails: {
    backgroundColor: colors.background,
    borderRadius: 13,
    padding: 14,
    gap: 13,
    marginBottom: 20,
  },

  adminDetailRow: {
    gap: 4,
  },

  adminDetailLabel: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },

  adminDetailValue: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },

  modalActions: {
    gap: 10,
  },

  modalButton: {
    borderRadius: 11,
    paddingVertical: 13,
    alignItems: 'center',
  },

  closeButton: {
    backgroundColor: colors.primary,
  },

  closeButtonText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '800',
  },

  deleteButton: {
    backgroundColor: '#FCE8E6',
  },

  deleteButtonText: {
    color: '#B42318',
    fontSize: 13,
    fontWeight: '800',
  },
  purgeButton: {
    backgroundColor: '#FCE8E6',
    borderRadius: 11,
    paddingVertical: 13,
    alignItems: 'center',
  },

  purgeButtonText: {
    color: '#B42318',
    fontSize: 13,
    fontWeight: '800',
  },

  purgeWarning: {
    color: '#B42318',
    backgroundColor: '#FCE8E6',
    padding: 12,
    borderRadius: 10,
    fontSize: 12,
    lineHeight: 19,
    marginBottom: 16,
  },

  purgePrompt: {
    color: colors.text,
    fontSize: 12,
    lineHeight: 19,
    fontWeight: '700',
    marginBottom: 10,
  },

  purgeInput: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 12,
    color: colors.text,
    fontSize: 14,
    marginBottom: 18,
  },

  purgeConfirmButton: {
    backgroundColor: '#B42318',
    borderRadius: 11,
    paddingVertical: 13,
    alignItems: 'center',
  },

  purgeConfirmButtonDisabled: {
    opacity: 0.45,
  },

  purgeConfirmButtonText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '800',
  },

  purgeCancelButton: {
    backgroundColor: colors.muted,
    borderRadius: 11,
    paddingVertical: 13,
    alignItems: 'center',
  },

  purgeCancelButtonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
});

export default styles;
