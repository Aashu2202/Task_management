import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Platform } from 'react-native';
import { colors } from '../theme/colors';

const Input = ({ label, error, icon, ...props }) => {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[
        styles.inputContainer, 
        isFocused && styles.inputFocused,
        error && styles.inputError
      ]}>
        {icon && <View style={styles.iconContainer}>{icon}</View>}
        <TextInput
          style={[
            styles.input, 
            props.multiline && styles.multilineInput,
            Platform.OS === 'web' && { outlineStyle: 'none' } // Remove ugly web outline
          ]}
          placeholderTextColor={colors.textMuted}
          onFocus={(e) => { setIsFocused(true); props.onFocus && props.onFocus(e); }}
          onBlur={(e) => { setIsFocused(false); props.onBlur && props.onBlur(e); }}
          {...props}
        />
      </View>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
    width: '100%',
  },
  label: {
    marginBottom: 8,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    letterSpacing: 0.5,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.glassBorder,
    borderRadius: 16,
    paddingHorizontal: 16,
    minHeight: 56,
  },
  inputFocused: {
    borderColor: colors.primaryLight,
    backgroundColor: 'rgba(124, 58, 237, 0.08)',
  },
  input: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 15,
    minHeight: 56,
  },
  iconContainer: {
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  multilineInput: {
    minHeight: 120,
    textAlignVertical: 'top',
    paddingTop: 16,
    paddingBottom: 16,
  },
  inputError: {
    borderColor: colors.danger,
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    marginTop: 6,
    marginLeft: 4,
  },
});

export default Input;
