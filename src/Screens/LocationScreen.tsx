// LocationScreen.tsx

import React from 'react';

import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  StatusBar,
} from 'react-native';

import {
  useNavigation,
} from '@react-navigation/native';

import Ionicons from 'react-native-vector-icons/Ionicons';

import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

const LocationScreen = () => {
  const navigation =
    useNavigation<any>();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F6F5F8"
      />

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() =>
            navigation.goBack()
          }>
          <Ionicons
            name="chevron-back"
            size={30}
            color="#111"
          />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>
          Select Your Location
        </Text>
      </View>

      {/* SEARCH BOX */}
      <TouchableOpacity
        activeOpacity={0.9}
        style={styles.searchContainer}
        onPress={() =>
          navigation.navigate(
            'LocationPickerScreen',
          )
        }>
        <TextInput
          editable={false}
          placeholder="Search an area or address"
          placeholderTextColor="#9A9A9A"
          style={styles.input}
        />

        <Ionicons
          name="search"
          size={28}
          color="#7A7A7A"
        />
      </TouchableOpacity>

      {/* CURRENT LOCATION BUTTON */}
      <TouchableOpacity
        style={
          styles.currentLocationBtn
        }
        onPress={() =>
          navigation.navigate(
            'LocationPickerScreen',
          )
        }>
        <MaterialIcons
          name="my-location"
          size={24}
          color="#FC8019"
        />

        <Text
          style={
            styles.currentLocationText
          }>
          Use Current Location
        </Text>
      </TouchableOpacity>

      {/* RECENTLY SEARCHED */}
      {/* <Text style={styles.sectionTitle}>
        RECENTLY SEARCHED
      </Text> */}

      {/* LOCATION CARD
      <TouchableOpacity
        style={styles.locationCard}
        onPress={() =>
          navigation.navigate(
            'LocationPickerScreen',
          )
        }>
        <View style={styles.distanceBox}>
          <Ionicons
            name="time-outline"
            size={24}
            color="#111"
          />

          <Text
            style={
              styles.distanceText
            }>
            9.7 km
          </Text>
        </View>

        <View style={styles.locationInfo}>
          <Text
            style={
              styles.locationName
            }>
            Salkia Chowrasta
          </Text>

          <Text
            style={
              styles.locationAddress
            }>
            Howrah, West Bengal
          </Text>
        </View>
      </TouchableOpacity> */}
    </SafeAreaView>
  );
};

export default LocationScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F5F8',
    paddingHorizontal: 18,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 28,
  },

  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111',
    marginLeft: 18,
  },

  searchContainer: {
    height: 74,
    backgroundColor: '#fff',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E3E3E3',
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent:
      'space-between',
  },

  input: {
    flex: 1,
    fontSize: 18,
    color: '#111',
  },

  currentLocationBtn: {
    height: 92,
    backgroundColor: '#fff',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E3E3E3',
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  currentLocationText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#4A4A4A',
    marginLeft: 14,
  },

  sectionTitle: {
    marginTop: 34,
    marginBottom: 22,
    fontSize: 18,
    fontWeight: '700',
    color: '#8A8A8A',
  },

  locationCard: {
    backgroundColor: '#fff',
    borderRadius: 28,
    padding: 22,
    flexDirection: 'row',
    alignItems: 'center',
  },

  distanceBox: {
    width: 92,
    height: 92,
    borderRadius: 20,
    backgroundColor: '#F7F7F7',
    justifyContent: 'center',
    alignItems: 'center',
  },

  distanceText: {
    marginTop: 8,
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
  },

  locationInfo: {
    marginLeft: 20,
    flex: 1,
  },

  locationName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111',
  },

  locationAddress: {
    marginTop: 8,
    fontSize: 18,
    color: '#777',
  },
});