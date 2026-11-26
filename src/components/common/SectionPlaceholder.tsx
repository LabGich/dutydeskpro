
import React from 'react';
import { Text, View } from 'react-native';
import styles from './SectionPlaceholder.styles';

type SectionPlaceholderProps = {
  title: string;
  description: string;
  icon: string;
};

export default function SectionPlaceholder({
  title,
  description,
  icon,
}: SectionPlaceholderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>{icon}</Text>
      </View>

      <Text style={styles.title}>{title}</Text>

      <Text style={styles.description}>{description}</Text>

      <View style={styles.statusBadge}>
        <Text style={styles.statusText}>Module ready for development</Text>
      </View>
    </View>
  );
}
