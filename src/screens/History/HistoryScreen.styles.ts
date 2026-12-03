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

  // Roster actions
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editButton: {
    backgroundColor: colors.primary,
  },
  deleteButton: {
    backgroundColor: colors.danger,
  },
  actionButtonText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700',
  },

  // Edit form
  editForm: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: 16,
    backgroundColor: colors.surface,
  },
  editFormTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 16,
  },
  fieldContainer: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 7,
  },
  textInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.background,
  },
  textArea: {
    minHeight: 85,
    textAlignVertical: 'top',
  },
  selectorRow: {
    flexDirection: 'row',
    gap: 10,
  },
  selectorButton: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  selectorButtonActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  selectorButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  selectorButtonTextActive: {
    color: colors.primary,
  },
  optionList: {
    gap: 8,
  },
  optionButton: {
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    backgroundColor: colors.background,
  },
  optionButtonActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  optionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  optionTitleActive: {
    color: colors.primary,
  },
  optionSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 3,
  },
  unavailableOption: {
    opacity: 0.45,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 9,
  },
  selectedAssignments: {
    marginTop: 16,
    padding: 12,
    borderRadius: 9,
    backgroundColor: colors.background,
  },
  selectedAssignmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  selectedAssignmentDetails: {
    flex: 1,
    paddingRight: 10,
  },
  removeButton: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 7,
    backgroundColor: colors.muted,
  },
  removeButtonText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.danger,
  },
  formButtonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  formButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 9,
  },
  saveButton: {
    backgroundColor: colors.primary,
  },
  cancelButton: {
    backgroundColor: colors.muted,
  },
  formButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.white,
  },
  cancelButtonText: {
    color: colors.text,
  },
  // Roster PNG export button
  exportButton: {
    backgroundColor: colors.accent,
  },

  // Hidden high-resolution roster export layout
  exportCaptureContainer: {
    position: 'absolute',
    left: -2000,
    top: 0,
    width: 1080,
  },

  exportViewShot: {
    width: 1080,
  },

  exportCanvas: {
    width: 1080,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 70,
    paddingTop: 65,
    paddingBottom: 50,
  },

  exportBrandHeader: {
    alignItems: 'center',
    marginBottom: 28,
  },

  exportBrandTitle: {
    fontSize: 48,
    fontWeight: '900',
    color: colors.primary,
    letterSpacing: 5,
  },

  exportBrandSubtitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 3,
    marginTop: 8,
  },

  exportPlatoon: {
    fontSize: 25,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: 2,
    marginTop: 12,
  },

  exportShiftHeading: {
    fontSize: 30,
    fontWeight: '900',
    color: colors.primary,
    marginBottom: 25,
    letterSpacing: 2,
  },

  exportAccentLine: {
    height: 7,
    backgroundColor: colors.accent,
    borderRadius: 5,
    marginBottom: 35,
  },

  exportMainHeading: {
    fontSize: 38,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 28,
  },

  exportInfoGrid: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 28,
    marginBottom: 38,
    gap: 22,
  },

  exportInfoItem: {
    gap: 6,
  },

  exportInfoLabel: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textSecondary,
    letterSpacing: 2,
  },

  exportInfoValue: {
    fontSize: 27,
    fontWeight: '700',
    color: colors.primary,
  },

  exportSectionHeading: {
    fontSize: 21,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: 2,
    marginBottom: 20,
  },

  exportWorkplaceGroup: {
    marginBottom: 28,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 22,
  },

  exportWorkplaceName: {
    fontSize: 25,
    fontWeight: '800',
    color: colors.primary,
    marginBottom: 15,
  },

  exportOfficerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  exportOfficerNumber: {
    width: 50,
    fontSize: 25,
    fontWeight: '700',
    color: colors.textSecondary,
  },

  exportOfficerName: {
    flex: 1,
    fontSize: 29,
    fontWeight: '800',
    color: colors.text,
  },

  exportOfficerRank: {
    fontSize: 23,
    fontWeight: '700',
    color: colors.textSecondary,
    marginLeft: 15,
  },

  exportEmptyText: {
    fontSize: 22,
    color: colors.textSecondary,
    paddingVertical: 25,
  },

  exportNotesContainer: {
    marginTop: 15,
    padding: 24,
    backgroundColor: colors.background,
    borderRadius: 14,
  },

  exportNotesText: {
    fontSize: 21,
    lineHeight: 32,
    color: colors.text,
  },

  exportWorkplaceNotes: {
    fontSize: 21,
    lineHeight: 31,
    color: colors.textSecondary,
    marginTop: 8,
  },

  exportMetadataContainer: {
    marginTop: 35,
    padding: 24,
    backgroundColor: colors.background,
    borderRadius: 14,
    gap: 15,
  },

  exportMetadataHeading: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.text,
    marginBottom: 5,
  },

  exportMetadataLabel: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textSecondary,
    marginBottom: 5,
  },

  exportMetadataValue: {
    fontSize: 21,
    fontWeight: '700',
    color: colors.text,
    lineHeight: 29,
  },

  exportFooter: {
    marginTop: 45,
    paddingTop: 22,
    borderTopWidth: 2,
    borderTopColor: colors.border,
    alignItems: 'center',
  },

  exportFooterText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textSecondary,
    letterSpacing: 2,
  },

  exportShiftGroup: {
    fontSize: 27,
    fontWeight: '900',
    color: colors.primary,
    marginBottom: 8,
    letterSpacing: 1,
  },

  exportShiftTime: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 12,
  },

});

export default styles;
