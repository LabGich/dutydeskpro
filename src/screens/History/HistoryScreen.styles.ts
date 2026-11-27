
import { StyleSheet } from 'react-native';
import colors from '../../theme/colors';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: colors.background,
  },
  heading: {
    fontSize: 23,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 10,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
    marginBottom: 30,
  },
  inspectButton: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 14,
  },
  inspectButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '600',
  },
  deleteButton: {
    backgroundColor: colors.danger,
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  deleteButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  warning: {
    color: colors.danger,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 16,
  },
});

export default styles;
