import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View, StyleSheet } from 'react-native';
import HomeScreen from './screens/HomeScreen';
import IntakeScreen from './screens/IntakeScreen';
import FarmerScreen from './screens/FarmerScreen';
import SyncScreen from './screens/SyncScreen';

const Tab = createBottomTabNavigator();

function TabIcon({ label, focused }) {
  const icons = {
    Home: '🏠',
    Intake: '📷',
    Farmers: '👨‍🌾',
    Sync: '📡',
  };
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={{ fontSize: 22 }}>{icons[label] || '•'}</Text>
      <Text style={{ fontSize: 10, color: focused ? '#16a34a' : '#9ca3af' }}>{label}</Text>
    </View>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarShowLabel: false,
          tabBarStyle: styles.tabBar,
          tabBarIcon: ({ focused }) => <TabIcon label={route.name} focused={focused} />,
        })}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Intake" component={IntakeScreen} />
        <Tab.Screen name="Farmers" component={FarmerScreen} />
        <Tab.Screen name="Sync" component={SyncScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#ffffff',
    borderTopColor: '#e5e7eb',
    borderTopWidth: 1,
    paddingTop: 6,
    paddingBottom: 8,
    height: 64,
  },
});
