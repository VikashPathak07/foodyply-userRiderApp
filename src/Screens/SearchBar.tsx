// src/screens/SearchBar.tsx

import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  FlatList,
  Text,
  Alert,
  ActivityIndicator,
} from 'react-native';
import Geolocation from 'react-native-geolocation-service';

interface SearchResult {
  id: string;
  address: string;
  latitude: number;
  longitude: number;
}

const SearchBar = ({navigation}: any) => {
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (text: string) => {
    setSearchText(text);

    if (text.length < 2) {
      setSearchResults([]);
      return;
    }

    setLoading(true);

    try {
      // Using Google Maps Geocoding API (you'll need to add your API key)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          text,
        )}&limit=5`,
      );

      const data = await response.json();

      if (data && data.length > 0) {
        const results: SearchResult[] = data.map((item: any, index: number) => ({
          id: `${index}`,
          address: item.display_name,
          latitude: parseFloat(item.lat),
          longitude: parseFloat(item.lon),
        }));

        setSearchResults(results);
      } else {
        setSearchResults([]);
      }
    } catch (error) {
      console.error('Search error:', error);
      Alert.alert('Search Error', 'Could not search for addresses. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAddress = async (result: SearchResult) => {
    try {
      // Navigate to MapViewScreen with the selected location
      navigation.navigate('MapViewScreen', {
        selectedLocation: {
          latitude: result.latitude,
          longitude: result.longitude,
          address: result.address,
        },
      });
      setSearchText('');
      setSearchResults([]);
    } catch (error) {
      console.error('Navigation error:', error);
      Alert.alert('Error', 'Could not navigate to map');
    }
  };

  const handleCurrentLocation = () => {
    setLoading(true);
    Geolocation.getCurrentPosition(
      position => {
        const { latitude, longitude } = position.coords;
        navigation.navigate('MapViewScreen', {
          selectedLocation: {
            latitude,
            longitude,
            address: `Lat: ${latitude}, Lon: ${longitude}`,
          },
        });
        setLoading(false);
      },
      error => {
        console.error('Location error:', error);
        Alert.alert('Location Error', 'Could not get your current location');
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
      },
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <TextInput
          placeholder="Search Address"
          placeholderTextColor="#999"
          value={searchText}
          onChangeText={handleSearch}
          editable={true}
          style={styles.searchInput}
        />
        {loading && <ActivityIndicator size="small" color="#000" style={styles.loader} />}
      </View>

      {searchResults.length > 0 && (
        <FlatList
          data={searchResults}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.resultItem}
              onPress={() => handleSelectAddress(item)}>
              <Text style={styles.resultText} numberOfLines={2}>
                📍 {item.address}
              </Text>
            </TouchableOpacity>
          )}
          keyExtractor={(item) => item.id}
          style={styles.resultsList}
        />
      )}

      <TouchableOpacity
        style={styles.currentLocationButton}
        onPress={handleCurrentLocation}
        disabled={loading}>
        <Text style={styles.buttonText}>
          📍 Use Current Location
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default SearchBar;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
  },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },

  searchInput: {
    flex: 1,
    height: 55,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    paddingHorizontal: 15,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },

  loader: {
    marginLeft: 10,
  },

  resultsList: {
    maxHeight: 300,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
    marginBottom: 20,
  },

  resultItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },

  resultText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },

  currentLocationButton: {
    backgroundColor: '#000',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
  },

  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});