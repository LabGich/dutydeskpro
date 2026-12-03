import { StyleSheet } from 'react-native';
import colors from '../../theme/colors';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    paddingBottom: 45,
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
  heading: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 6,
    marginBottom: 22,
    lineHeight: 21,
  },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 18,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginTop: 16,
    marginBottom: 7,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.background,
  },
  notesInput: {
    height: 85,
    paddingTop: 12,
  },
  helperText: {
    fontSize: 11,
    lineHeight: 17,
    color: colors.textSecondary,
    marginTop: 8,
  },
  sectionDescription: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.textSecondary,
    marginTop: 6,
    marginBottom: 12,
  },
  timeInputRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timeInputColumn: {
    flex: 1,
  },
  addShiftButton: {
    minHeight: 46,
    backgroundColor: colors.primary,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  addShiftButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  shiftList: {
    marginTop: 16,
    gap: 9,
  },
  shiftCard: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
  },
  selectedShiftCard: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  shiftCardDetails: {
    marginBottom: 10,
  },
  shiftCardName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  shiftCardTime: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
  shiftCardCount: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4,
  },
  shiftCardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectShiftButton: {
    flex: 1,
    backgroundColor: colors.primary,
    paddingVertical: 9,
    borderRadius: 7,
    alignItems: 'center',
  },
  selectShiftButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.white,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  workplaceList: {
    gap: 9,
    marginBottom: 25,
  },
  workplaceOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    padding: 14,
  },
  selectedWorkplace: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  workplaceOptionDetails: {
    flex: 1,
    marginRight: 10,
  },
  workplaceOptionName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  selectedWorkplaceText: {
    color: colors.primary,
  },
  workplaceDescription: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
  workplaceCount: {
    backgroundColor: colors.muted,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
  },
  workplaceCountText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  officerSection: {
    marginBottom: 25,
  },
  currentSelection: {
    backgroundColor: colors.primaryLight,
    borderRadius: 9,
    padding: 12,
    marginBottom: 9,
  },
  currentSelectionLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  currentSelectionValue: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '700',
    marginTop: 4,
  },
  officerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    padding: 14,
    marginBottom: 8,
  },
  selectedOfficer: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  disabledOfficer: {
    opacity: 0.55,
  },
  officerOptionDetails: {
    flex: 1,
    marginRight: 10,
  },
  officerOptionName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  officerOptionRank: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 3,
  },
  assignedElsewhereText: {
    fontSize: 11,
    color: colors.warning,
    marginTop: 4,
  },
  selectionIndicator: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  selectedIndicator: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  selectionIndicatorText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  selectedIndicatorText: {
    color: colors.white,
  },
  previewCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 22,
  },
  previewShiftHeader: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 13,
    marginTop: 13,
  },
  previewShiftName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  previewShiftTime: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4,
  },
  selectedShiftText: {
    color: colors.white,
  },
  previewWorkplace: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
    marginTop: 12,
  },
  previewWorkplaceName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 8,
  },
  previewOfficer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  previewOfficerDetails: {
    flex: 1,
  },
  previewOfficerName: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  previewOfficerRank: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 3,
  },
  removeButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
    backgroundColor: '#FCECEC',
  },
  removeButtonText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.danger,
  },
  saveButton: {
    height: 52,
    backgroundColor: colors.primary,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.5,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 18,
    lineHeight: 20,
  },
});

export default styles;
