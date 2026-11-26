
import React from 'react';
import {
  ScrollView,
  Text,
  View,
} from 'react-native';

import styles from './DashboardScreen.styles';

type MetricCardProps = {
  label: string;
  value: string;
  description: string;
  icon: string;
};

function MetricCard({
  label,
  value,
  description,
  icon,
}: MetricCardProps) {
  return (
    <View style={styles.metricCard}>
      <View style={styles.metricTop}>
        <Text style={styles.metricIcon}>{icon}</Text>
        <Text style={styles.metricValue}>{value}</Text>
      </View>

      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricDescription}>
        {description}
      </Text>
    </View>
  );
}

type ModuleCardProps = {
  title: string;
  description: string;
  icon: string;
};

function ModuleCard({
  title,
  description,
  icon,
}: ModuleCardProps) {
  return (
    <View style={styles.moduleCard}>
      <View style={styles.moduleIconContainer}>
        <Text style={styles.moduleIcon}>{icon}</Text>
      </View>

      <View style={styles.moduleContent}>
        <Text style={styles.moduleTitle}>{title}</Text>
        <Text style={styles.moduleDescription}>
          {description}
        </Text>
      </View>

      <View style={styles.comingSoon}>
        <Text style={styles.comingSoonText}>
          Coming soon
        </Text>
      </View>
    </View>
  );
}

export default function DashboardScreen() {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.brandContainer}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>D</Text>
          </View>

          <View>
            <Text style={styles.brandName}>
              DutyDeskPro
            </Text>
            <Text style={styles.brandSubtitle}>
              Duty Allocation Management
            </Text>
          </View>
        </View>

        <View style={styles.offlineBadge}>
          <View style={styles.offlineDot} />
          <Text style={styles.offlineText}>Offline</Text>
        </View>
      </View>

      <View style={styles.welcomeCard}>
        <Text style={styles.welcomeEyebrow}>
          DUTY MANAGEMENT SYSTEM
        </Text>

        <Text style={styles.welcomeTitle}>
          Welcome to DutyDeskPro
        </Text>

        <Text style={styles.welcomeDescription}>
          Manage officers, organize workplaces and prepare
          daily duty allocations from one place.
        </Text>

        <View style={styles.welcomeFooter}>
          <View style={styles.welcomeFooterDot} />
          <Text style={styles.welcomeFooterText}>
            Your data stays on this device
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <Text style={styles.sectionCaption}>
            Your current records
          </Text>
        </View>

        <View style={styles.metricsGrid}>
          <MetricCard
            icon="01"
            value="0"
            label="Officers"
            description="Registered personnel"
          />

          <MetricCard
            icon="02"
            value="0"
            label="Workplaces"
            description="Duty locations"
          />

          <MetricCard
            icon="03"
            value="0"
            label="Allocations"
            description="Duties prepared"
          />
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Management
          </Text>
          <Text style={styles.sectionCaption}>
            Application modules
          </Text>
        </View>

        <View style={styles.modulesContainer}>
          <ModuleCard
            icon="01"
            title="Officer Management"
            description="Register and manage officer records."
          />

          <ModuleCard
            icon="02"
            title="Workplace Management"
            description="Create and organize duty locations."
          />

          <ModuleCard
            icon="03"
            title="Duty Allocations"
            description="Prepare day and night duty rosters."
          />

          <ModuleCard
            icon="04"
            title="Allocation History"
            description="Review and manage previous rosters."
          />
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerBrand}>DUTYDESKPRO</Text>

        <Text style={styles.footerText}>
          Professional duty allocation management
        </Text>

        <Text style={styles.footerVersion}>
          Version 1.0.0 · Local mode
        </Text>
      </View>
    </ScrollView>
  );
}
