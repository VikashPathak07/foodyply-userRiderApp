// src/screens/HomeScreen.tsx

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  PermissionsAndroid,
  Platform,
  Alert,
} from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import GlobalLocationPermission from '../GlobalContainer/GlobalLocationPermission';

const Map = ({navigation}: any) => {
  const [loading, setLoading] = useState(true);
  const [locationReady, setLocationReady] = useState(false);

  useEffect(() => {
    initializeLocation();
  }, []);

  const initializeLocation = async () => {
    try {
      const permission = await GlobalLocationPermission.request();
      
      if (permission === 'granted') {
        getCurrentLocation();
        setLocationReady(true);
      } else {
        Alert.alert('Permission Required', 'Location permission is needed to use this feature');
        setLoading(false);
      }
    } catch (error) {
      console.error('Error initializing location:', error);
      setLoading(false);
    }
  };

  const getCurrentLocation = () => {
    Geolocation.getCurrentPosition(
      position => {
        console.log('Location obtained:', position.coords);
        setLoading(false);
      },
      error => {
        console.error('Error getting location:', error);
        Alert.alert('Location Error', 'Could not get your current location. Please try again.');
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
      }
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#000" />
        <Text style={styles.loadingText}>Getting your location...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Find Food Nearby</Text>
      
      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('SearchBar')}>
        <Text style={styles.buttonText}>
          📍 Search Address
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.mapButton]}
        onPress={() => navigation.navigate('MapViewScreen')}>
        <Text style={styles.buttonText}>
          🗺️ View Map
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default Map;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 20,
  },

  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 40,
    color: '#000',
  },

  button: {
    backgroundColor: '#000',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 10,
    marginBottom: 15,
    width: '100%',
    alignItems: 'center',
  },

  mapButton: {
    backgroundColor: '#333',
  },

  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },

  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
});