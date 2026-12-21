import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { LearnStackParamList } from './types';
import LearnHomeScreen from '../screens/learn/LearnHomeScreen';
import LearnLessonsScreen from '../screens/learn/LearnLessonsScreen';
import LearnPlayScreen from '../screens/learn/LearnPlayScreen';
import LearnStatsScreen from '../screens/learn/LearnStatsScreen';
import { colors } from '../theme/colors';

const Stack = createNativeStackNavigator<LearnStackParamList>();

export default function LearnNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '800' },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="LearnHome" component={LearnHomeScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="LearnLessons"
        component={LearnLessonsScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen name="LearnPlay" component={LearnPlayScreen} options={{ title: 'Dars' }} />
      <Stack.Screen name="LearnStats" component={LearnStatsScreen} options={{ title: 'Statistika' }} />
    </Stack.Navigator>
  );
}
