
import { StyleSheet } from 'react-native';
import colors from './src/theme/colors';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.background,
  },

  loadingBrand: {
    alignItems: 'center',
    marginBottom: 55,
  },

  loadingLogo: {
    width: 86,
    height: 86,
    borderRadius: 25,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    elevation: 6,
  },

  loadingLogoText: {
    color: colors.white,
    fontSize: 52,
    fontWeight: '900',
  },

  loadingBrandName: {
    color: colors.primary,
    fontSize: 29,
    fontWeight: '900',
    letterSpacing: 1,
  },

  loadingBrandSubtitle: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
    marginTop: 7,
  },

  loadingIndicatorContainer: {
    alignItems: 'center',
  },

  loadingText: {
    marginTop: 18,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },

  loadingAccent: {
    width: 45,
    height: 4,
    borderRadius: 5,
    backgroundColor: colors.accent,
    marginTop: 25,
  },

  loadingFooter: {
    position: 'absolute',
    bottom: 35,
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
  },

  errorText: {
    fontSize: 15,
    color: colors.danger,
    textAlign: 'center',
  },
});

export default styles;
