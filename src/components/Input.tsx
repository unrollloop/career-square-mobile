import { useState, type ReactNode } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { useTheme } from "../theme/ThemeContext";
import { radius, spacing } from "../theme/tokens";

interface InputProps extends TextInputProps {
  label?: string;
  error?: string | null;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
}

export function Input({
  label,
  error,
  leftIcon,
  rightSlot,
  style,
  multiline,
  ...rest
}: InputProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? colors.danger
    : focused
      ? colors.accent
      : colors.borderStrong;

  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text style={[styles.label, { color: colors.textPrimary }]}>{label}</Text>
      ) : null}
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.surface,
            borderColor,
            minHeight: multiline ? 96 : 44,
            alignItems: multiline ? "flex-start" : "center",
            paddingVertical: multiline ? spacing[3] : 0,
          },
        ]}
      >
        {leftIcon ? <View style={styles.left}>{leftIcon}</View> : null}
        <TextInput
          {...rest}
          multiline={multiline}
          placeholderTextColor={colors.textTertiary}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[
            styles.input,
            {
              color: colors.textPrimary,
              textAlignVertical: multiline ? "top" : "center",
            },
            style,
          ]}
        />
        {rightSlot ? <View style={styles.right}>{rightSlot}</View> : null}
      </View>
      {error ? (
        <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
  },
  container: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
  },
  left: {
    marginRight: 8,
  },
  right: {
    marginLeft: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 8,
  },
  error: {
    fontSize: 12,
    fontWeight: "500",
  },
});
