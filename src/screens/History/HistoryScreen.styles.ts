
import { StyleSheet } from 'react-native';
import colors from '../../theme/colors';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 30,
    flexGrow: 1,
  },
  header: {
    marginBottom: 20,
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
  },
  totalCount: {
    marginTop: 16,
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  rosterCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  rosterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  rosterMainDetails: {
    flex: 1,
    paddingRight: 12,
  },
  rosterDate: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 5,
  },
  rosterMainPlace: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: 5,
  },
  rosterSummary: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  rosterHeaderRight: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shiftBadge: {
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    fontSize: 11,
    fontWeight: '700',
  },
  dayBadge: {
    backgroundColor: colors.primaryLight,
    color: colors.primary,
  },
  nightBadge: {
    backgroundColor: colors.muted,
    color: colors.text,
  },
  expandIcon: {
    fontSize: 22,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  rosterDetails: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: 16,
  },
  detailsLoader: {
    paddingVertical: 20,
  },
  emptyDetails: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 12,
  },
  workplaceGroup: {
    marginBottom: 18,
  },
  workplaceName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 8,
  },
  officerRow: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    marginBottom: 6,
    backgroundColor: colors.background,
    borderRadius: 8,
  },
  officerDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  officerName: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    flexShrink: 1,
  },
  officerRank: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  notesContainer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
    marginTop: 4,
  },
  notesLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 5,
  },
  notesText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    marginTop: 14,
    fontSize: 14,
    color: colors.textSecondary,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  workplaceSummary: {
  marginTop: 5,
  marginBottom: 5,
},
workplaceSummaryLabel: {
  fontSize: 11,
  fontWeight: '700',
  color: colors.textSecondary,
  marginBottom: 3,
},
workplaceSummaryText: {
  fontSize: 13,
  fontWeight: '600',
  color: colors.primary,
  lineHeight: 19,
},
});

export default styles;
