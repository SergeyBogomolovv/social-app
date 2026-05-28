import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '../store/auth';

export default function Index() {
  const { currentUser, isReady } = useAuth();

  if (!isReady) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1a1a2e' }}>
        <ActivityIndicator color="#e94560" />
      </View>
    );
  }

  return <Redirect href={currentUser ? '/(tabs)/home' : '/(auth)/login'} />;
}
