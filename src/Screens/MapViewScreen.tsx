// MapScreen.tsx

import React, { useEffect, useRef, useState } from 'react';

import {
  View,
  StyleSheet,
  Text,
  PermissionsAndroid,
  Platform,
  TouchableOpacity,
  TextInput,
  FlatList,
  StatusBar,
  Image,
} from 'react-native';

import MapLibreGL from '@maplibre/maplibre-react-native';

import Geolocation from 'react-native-geolocation-service';

import axios from 'axios';

MapLibreGL.setAccessToken(null);

type LocationType = {
  latitude: number;
  longitude: number;
};

export default function MapScreen() {
  const cameraRef = useRef<any>(null);

  const searchTimeout = useRef<any>(null);

  const bikeAnimationRef = useRef<any>(null);

  // LIVE BLUE DOT
  const [showLiveMarker, setShowLiveMarker] = useState(false);

  // SEARCH
  const [pickupText, setPickupText] = useState('');

  const [destinationText, setDestinationText] = useState('');

  const [activeInput, setActiveInput] = useState('pickup');

  const [searchResults, setSearchResults] = useState<any[]>([]);

  // CURRENT LOCATION
  const [currentLocation, setCurrentLocation] = useState<LocationType | null>(
    null,
  );

  // CURRENT ADDRESS
  const [currentAddress, setCurrentAddress] = useState('');

  // PICKUP
  const [pickupLocation, setPickupLocation] = useState<LocationType | null>(
    null,
  );

  // DESTINATION
  const [destinationLocation, setDestinationLocation] =
    useState<LocationType | null>(null);

  // BIKE
  const [riderLocation, setRiderLocation] = useState<LocationType | null>(null);

  // ROUTE
  const [routeCoordinates, setRouteCoordinates] = useState<any[]>([]);

  const [distance, setDistance] = useState(0);

  const [duration, setDuration] = useState(0);

  // ============================================
  // LOCATION PERMISSION
  // ============================================

  useEffect(() => {
    requestPermission();
  }, []);

  // ============================================
  // LIVE LOCATION
  // ============================================

  useEffect(() => {
    let watchId: any;

    watchId = Geolocation.watchPosition(
      position => {
        const lat = position.coords.latitude;

        const lng = position.coords.longitude;

        const current = {
          latitude: lat,
          longitude: lng,
        };

        setCurrentLocation(current);

        // LIVE PICKUP UPDATE
        if (showLiveMarker) {
          setPickupLocation({
            latitude: lat,
            longitude: lng,
          });
        }

        // GET ADDRESS
        getAddress(lat, lng);

        // FIRST TIME
        setPickupLocation(prev => {
          if (!prev) {
            return current;
          }

          return prev;
        });

        setPickupText(prev => {
          if (!prev) {
            return 'Current Location';
          }

          return prev;
        });
      },

      error => {
        console.log(error);
      },

      {
        enableHighAccuracy: true,
        distanceFilter: 10,
        interval: 5000,
        fastestInterval: 4000,
      },
    );

    return () => {
      if (watchId) {
        Geolocation.clearWatch(watchId);
      }

      if (bikeAnimationRef.current) {
        clearInterval(bikeAnimationRef.current);
      }
    };
  }, [showLiveMarker]);

  // ============================================
  // LOCATION PERMISSION
  // ============================================

  const requestPermission = async () => {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        );

        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          getCurrentLocation();
        }
      } else {
        getCurrentLocation();
      }
    } catch (error) {
      console.log(error);
    }
  };

  // ============================================
  // GET CURRENT LOCATION
  // ============================================

  const getCurrentLocation = () => {
    Geolocation.getCurrentPosition(
      position => {
        const lat = position.coords.latitude;

        const lng = position.coords.longitude;

        const current = {
          latitude: lat,
          longitude: lng,
        };

        setCurrentLocation(current);

        setPickupLocation(current);

        getAddress(lat, lng);

        // CAMERA OPEN MORE ZOOM
        cameraRef.current?.setCamera({
          centerCoordinate: [lng, lat],
          zoomLevel: 19,
          animationDuration: 1500,
        });
      },

      error => {
        console.log(error);
      },

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
      },
    );
  };

  // ============================================
  // GET ADDRESS
  // ============================================

  const getAddress = async (lat: number, lng: number) => {
    try {
      const response = await axios.get(
        'https://nominatim.openstreetmap.org/reverse',
        {
          params: {
            format: 'json',
            lat,
            lon: lng,
          },

          headers: {
            'User-Agent': 'ReactNativeApp',
          },
        },
      );

      const address = response.data.display_name;

      setCurrentAddress(address);

      // LIVE PICKUP SEARCHBAR
      if (showLiveMarker) {
        setPickupText(address);
      }
    } catch (error) {
      console.log(error);
    }
  };

  // ============================================
  // SEARCH LOCATION
  // ============================================

  const searchLocation = async (text: string, type: string) => {
    if (type === 'pickup') {
      setPickupText(text);
    } else {
      setDestinationText(text);
    }

    setActiveInput(type);

    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
    }

    if (text.trim().length < 3) {
      setSearchResults([]);

      return;
    }

    searchTimeout.current = setTimeout(async () => {
      try {
        const response = await axios.get(
          'https://nominatim.openstreetmap.org/search',
          {
            params: {
              q: text,
              format: 'json',
              addressdetails: 1,
              limit: 10,
            },

            headers: {
              'User-Agent': 'ReactNativeApp',
            },
          },
        );

        setSearchResults(response.data);
      } catch (error) {
        console.log(error);
      }
    }, 700);
  };

  // ============================================
  // BIKE ANIMATION
  // ============================================

  const animateBike = (coordinates: any[]) => {
    if (bikeAnimationRef.current) {
      clearInterval(bikeAnimationRef.current);
    }

    let index = 0;

    bikeAnimationRef.current = setInterval(() => {
      if (index < coordinates.length) {
        const point = coordinates[index];

        setRiderLocation({
          latitude: point[1],
          longitude: point[0],
        });

        // BIKE SPEED
        index = index + 10;
      } else {
        clearInterval(bikeAnimationRef.current);
      }
    }, 250);
  };

  // ============================================
  // GET ROUTE
  // ============================================

  const getRoute = async (
    startLng: number,
    startLat: number,
    endLng: number,
    endLat: number,
  ) => {
    try {
      const response = await axios.get(
        `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`,
      );

      const route = response.data.routes[0];

      const coordinates = route.geometry.coordinates;

      setRouteCoordinates(coordinates);

      setDistance(route.distance / 1000);

      setDuration(route.duration / 60);

      animateBike(coordinates);
    } catch (error) {
      console.log(error);
    }
  };

  // ============================================
  // SELECT LOCATION
  // ============================================

  const selectLocation = (item: any) => {
    const lat = parseFloat(item.lat);

    const lng = parseFloat(item.lon);

    // STOP LIVE MODE
    setShowLiveMarker(false);

    // PICKUP
    if (activeInput === 'pickup') {
      setPickupLocation({
        latitude: lat,
        longitude: lng,
      });

      setPickupText(item.display_name);

      if (destinationLocation) {
        getRoute(
          lng,
          lat,
          destinationLocation.longitude,
          destinationLocation.latitude,
        );
      }
    }

    // DESTINATION
    else {
      setDestinationLocation({
        latitude: lat,
        longitude: lng,
      });

      setDestinationText(item.display_name);

      if (pickupLocation) {
        getRoute(pickupLocation.longitude, pickupLocation.latitude, lng, lat);
      }
    }

    // CAMERA MOVE MORE CLOSE
    cameraRef.current?.setCamera({
      centerCoordinate: [lng, lat],
      zoomLevel: 19,
      animationDuration: 1200,
    });

    setSearchResults([]);
  };

  return (
    <View style={styles.container}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="dark-content"
      />

      {/* SEARCH */}
      <View style={styles.searchContainer}>
        {/* PICKUP */}
        <View style={styles.searchInputContainer}>
          <Text style={styles.icon}>📍</Text>

          <TextInput
            placeholder="Pickup location"
            placeholderTextColor="#666"
            value={pickupText}
            onChangeText={text => searchLocation(text, 'pickup')}
            style={styles.searchInput}
          />
        </View>

        {/* DESTINATION */}
        <View
          style={[
            styles.searchInputContainer,
            {
              marginTop: 10,
            },
          ]}
        >
          <Text style={styles.icon}>🏁</Text>

          <TextInput
            placeholder="Destination location"
            placeholderTextColor="#666"
            value={destinationText}
            onChangeText={text => searchLocation(text, 'destination')}
            style={styles.searchInput}
          />
        </View>

        {/* SEARCH RESULTS */}
        {searchResults.length > 0 && (
          <FlatList
            data={searchResults}
            keyExtractor={(item, index) => index.toString()}
            style={styles.resultList}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.resultItem}
                onPress={() => selectLocation(item)}
              >
                <Text style={styles.resultText}>{item.display_name}</Text>
              </TouchableOpacity>
            )}
          />
        )}
      </View>

      {/* MAP */}
      <MapLibreGL.MapView
        style={styles.map}
        preferredFramesPerSecond={30}
        logoEnabled={false}
        compassEnabled={true}
        rotateEnabled={true}
        scrollEnabled={true}
        zoomEnabled={true}
        pitchEnabled={true}
        mapStyle={'https://tiles.openfreemap.org/styles/liberty'}
      >
        {/* CAMERA */}
        <MapLibreGL.Camera
          ref={cameraRef}
          zoomLevel={19}
          animationMode="flyTo"
          animationDuration={1200}
        />

        {/* ROUTE */}
        {routeCoordinates.length > 0 && (
          <MapLibreGL.ShapeSource
            id="routeSource"
            shape={{
              type: 'Feature',

              properties: {},

              geometry: {
                type: 'LineString',

                coordinates: routeCoordinates,
              },
            }}
          >
            <MapLibreGL.LineLayer
              id="routeLayer"
              style={{
                lineColor: '#007AFF',

                lineWidth: 6,

                lineOpacity: 0.9,

                lineCap: 'round',

                lineJoin: 'round',
              }}
            />
          </MapLibreGL.ShapeSource>
        )}

        {/* LIVE BLUE DOT */}
        {showLiveMarker && currentLocation && (
          <MapLibreGL.PointAnnotation
            id="liveLocationMarker"
            coordinate={[currentLocation.longitude, currentLocation.latitude]}
          >
            <View style={styles.liveMarkerContainer}>
              <View style={styles.liveMarker} />
            </View>
          </MapLibreGL.PointAnnotation>
        )}

        {/* PICKUP */}
        {pickupLocation && (
          <MapLibreGL.PointAnnotation
            id="pickupMarker"
            draggable
            coordinate={[pickupLocation.longitude, pickupLocation.latitude]}
            onDragEnd={async e => {
              // STOP LIVE MODE
              setShowLiveMarker(false);

              const coords = e.geometry.coordinates;

              const lng = coords[0];

              const lat = coords[1];

              setPickupLocation({
                latitude: lat,
                longitude: lng,
              });

              try {
                const response = await axios.get(
                  'https://nominatim.openstreetmap.org/reverse',
                  {
                    params: {
                      format: 'json',
                      lat,
                      lon: lng,
                    },

                    headers: {
                      'User-Agent': 'ReactNativeApp',
                    },
                  },
                );

                setPickupText(response.data.display_name);
              } catch (error) {
                console.log(error);
              }

              if (destinationLocation) {
                getRoute(
                  lng,
                  lat,
                  destinationLocation.longitude,
                  destinationLocation.latitude,
                );
              }

              // CAMERA MOVE MORE CLOSE
              cameraRef.current?.setCamera({
                centerCoordinate: [lng, lat],
                zoomLevel: 19,
                animationDuration: 1200,
              });
            }}
          >
            <View>
              <Text
                style={{
                  fontSize: 40,
                }}
              >
                📍
              </Text>
            </View>
          </MapLibreGL.PointAnnotation>
        )}

        {/* DESTINATION */}
        {destinationLocation && (
          <MapLibreGL.PointAnnotation
            id="destinationMarker"
            draggable
            coordinate={[
              destinationLocation.longitude,
              destinationLocation.latitude,
            ]}
            onDragEnd={async e => {
              const coords = e.geometry.coordinates;

              const lng = coords[0];

              const lat = coords[1];

              setDestinationLocation({
                latitude: lat,
                longitude: lng,
              });

              try {
                const response = await axios.get(
                  'https://nominatim.openstreetmap.org/reverse',
                  {
                    params: {
                      format: 'json',
                      lat,
                      lon: lng,
                    },

                    headers: {
                      'User-Agent': 'ReactNativeApp',
                    },
                  },
                );

                setDestinationText(response.data.display_name);
              } catch (error) {
                console.log(error);
              }

              if (pickupLocation) {
                getRoute(
                  pickupLocation.longitude,
                  pickupLocation.latitude,
                  lng,
                  lat,
                );
              }

              // CAMERA MOVE MORE CLOSE
              cameraRef.current?.setCamera({
                centerCoordinate: [lng, lat],
                zoomLevel: 19,
                animationDuration: 1200,
              });
            }}
          >
            <View>
              <Text
                style={{
                  fontSize: 40,
                }}
              >
                🏁
              </Text>
            </View>
          </MapLibreGL.PointAnnotation>
        )}

        {/* BIKE */}
        {riderLocation && (
          <MapLibreGL.MarkerView
            id="bikeMarker"
            coordinate={[riderLocation.longitude, riderLocation.latitude]}
          >
            <View>
              <Image
                source={require('../assets/images/bike.gif')}
                style={{
                  width: 60,
                  height: 60,
                  resizeMode: 'contain',
                }}
              />
            </View>
          </MapLibreGL.MarkerView>
        )}
      </MapLibreGL.MapView>

      {/* GPS BUTTON */}
      <TouchableOpacity
        style={styles.gpsButton}
        onPress={() => {
          if (currentLocation) {
            // ENABLE LIVE MODE
            setShowLiveMarker(true);

            // MOVE PICKUP PIN
            setPickupLocation({
              latitude: currentLocation.latitude,

              longitude: currentLocation.longitude,
            });

            // UPDATE PICKUP BAR
            setPickupText(currentAddress);

            // CAMERA MOVE MORE CLOSE
            cameraRef.current?.setCamera({
              centerCoordinate: [
                currentLocation.longitude,
                currentLocation.latitude,
              ],
              zoomLevel: 19,
              animationDuration: 1200,
            });
          }
        }}
      >
        <Text style={styles.buttonText}>◎</Text>
      </TouchableOpacity>

      {/* CARD */}
      <View style={styles.bottomCard}>
        <Text style={styles.title}>Route Details</Text>

        <Text style={styles.text}>Distance: {distance.toFixed(2)} km</Text>

        <Text style={styles.text}>Duration: {duration.toFixed(0)} min</Text>

        <Text style={styles.text}>Current Location:</Text>

        <Text style={styles.addressText}>{currentAddress}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  map: {
    flex: 1,
  },

  searchContainer: {
    position: 'absolute',

    top: 55,

    left: 15,

    right: 15,

    zIndex: 999,
  },

  searchInputContainer: {
    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#fff',

    borderRadius: 30,

    height: 55,

    paddingHorizontal: 15,

    elevation: 8,
  },

  icon: {
    fontSize: 22,

    marginRight: 10,
  },

  searchInput: {
    flex: 1,

    fontSize: 16,

    color: '#000',
  },

  resultList: {
    backgroundColor: '#fff',

    marginTop: 8,

    borderRadius: 20,

    maxHeight: 250,

    elevation: 8,
  },

  resultItem: {
    padding: 15,

    borderBottomWidth: 1,

    borderBottomColor: '#eee',
  },

  resultText: {
    color: '#000',

    fontSize: 14,
  },

  liveMarkerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  liveMarker: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#007AFF',
    borderWidth: 4,
    borderColor: '#fff',
  },

  gpsButton: {
    position: 'absolute',

    right: 20,

    bottom: 220,

    width: 60,

    height: 60,

    borderRadius: 30,

    backgroundColor: '#fff',

    justifyContent: 'center',

    alignItems: 'center',

    elevation: 8,
  },

  buttonText: {
    fontSize: 28,
  },

  bottomCard: {
    position: 'absolute',

    bottom: 20,

    left: 15,

    right: 15,

    backgroundColor: '#fff',

    borderRadius: 25,

    padding: 20,

    elevation: 10,
  },

  title: {
    fontSize: 20,

    fontWeight: '700',

    color: '#000',

    marginBottom: 10,
  },

  text: {
    fontSize: 15,

    color: '#333',

    marginBottom: 6,
  },

  addressText: {
    marginTop: 5,

    color: '#555',

    fontSize: 14,

    lineHeight: 20,
  },
});

















// // MapScreen.tsx

// import React, {
//   useEffect,
//   useRef,
//   useState,
// } from 'react';

// import {
//   View,
//   StyleSheet,
//   Text,
//   PermissionsAndroid,
//   Platform,
//   TouchableOpacity,
//   TextInput,
//   FlatList,
//   StatusBar,
//   Image,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// type LocationType = {
//   latitude: number;
//   longitude: number;
// };

// export default function MapScreen() {

//   const cameraRef =
//     useRef<any>(null);

//   const searchTimeout =
//     useRef<any>(null);

//   const bikeAnimationRef =
//     useRef<any>(null);

//   // MAP TYPE
//   const [isSatellite, setIsSatellite] =
//     useState(false);

//   // SHOW LIVE MARKER
//   const [
//     showLiveMarker,
//     setShowLiveMarker,
//   ] = useState(false);

//   // SEARCH
//   const [pickupText, setPickupText] =
//     useState('');

//   const [
//     destinationText,
//     setDestinationText,
//   ] = useState('');

//   const [activeInput, setActiveInput] =
//     useState('pickup');

//   const [searchResults, setSearchResults] =
//     useState<any[]>([]);

//   // CURRENT LOCATION
//   const [currentLocation, setCurrentLocation] =
//     useState<LocationType | null>(
//       null,
//     );

//   // CURRENT ADDRESS
//   const [currentAddress, setCurrentAddress] =
//     useState('');

//   // PICKUP
//   const [pickupLocation, setPickupLocation] =
//     useState<LocationType | null>(
//       null,
//     );

//   // DESTINATION
//   const [
//     destinationLocation,
//     setDestinationLocation,
//   ] = useState<LocationType | null>(
//       null,
//     );

//   // BIKE
//   const [riderLocation, setRiderLocation] =
//     useState<LocationType | null>(
//       null,
//     );

//   // ROUTE
//   const [routeCoordinates, setRouteCoordinates] =
//     useState<any[]>([]);

//   const [distance, setDistance] =
//     useState(0);

//   const [duration, setDuration] =
//     useState(0);

//   // LOCATION PERMISSION
//   useEffect(() => {
//     requestPermission();
//   }, []);

//   // LIVE LOCATION
//   useEffect(() => {

//     let watchId: any;

//     watchId =
//       Geolocation.watchPosition(
//         position => {

//           const lat =
//             position.coords.latitude;

//           const lng =
//             position.coords.longitude;

//           const current = {
//             latitude: lat,
//             longitude: lng,
//           };

//           setCurrentLocation(current);

//           // ADDRESS
//           getAddress(lat, lng);

//           // FIRST TIME
//           setPickupLocation(prev => {
//             if (!prev) {
//               return current;
//             }

//             return prev;
//           });

//           setPickupText(prev => {
//             if (!prev) {
//               return 'Current Location';
//             }

//             return prev;
//           });
//         },

//         error => {
//           console.log(error);
//         },

//         {
//           enableHighAccuracy: true,
//           distanceFilter: 10,
//           interval: 5000,
//           fastestInterval: 4000,
//         },
//       );

//     return () => {

//       if (watchId) {
//         Geolocation.clearWatch(watchId);
//       }

//       if (
//         bikeAnimationRef.current
//       ) {
//         clearInterval(
//           bikeAnimationRef.current,
//         );
//       }
//     };
//   }, []);

//   // LOCATION PERMISSION
//   const requestPermission =
//     async () => {

//       try {

//         if (
//           Platform.OS === 'android'
//         ) {

//           const granted =
//             await PermissionsAndroid.request(
//               PermissionsAndroid
//                 .PERMISSIONS
//                 .ACCESS_FINE_LOCATION,
//             );

//           if (
//             granted ===
//             PermissionsAndroid
//               .RESULTS.GRANTED
//           ) {
//             getCurrentLocation();
//           }

//         } else {
//           getCurrentLocation();
//         }

//       } catch (error) {
//         console.log(error);
//       }
//     };

//   // GET CURRENT LOCATION
//   const getCurrentLocation =
//     () => {

//       Geolocation.getCurrentPosition(
//         position => {

//           const lat =
//             position.coords.latitude;

//           const lng =
//             position.coords.longitude;

//           const current = {
//             latitude: lat,
//             longitude: lng,
//           };

//           setCurrentLocation(current);

//           setPickupLocation(current);

//           // ADDRESS
//           getAddress(lat, lng);

//           // CAMERA
//           cameraRef.current?.flyTo(
//             [lng, lat],
//             1500,
//           );
//         },

//         error => {
//           console.log(error);
//         },

//         {
//           enableHighAccuracy: true,
//           timeout: 15000,
//           maximumAge: 10000,
//         },
//       );
//     };

//   // GET ADDRESS
//   const getAddress =
//     async (
//       lat: number,
//       lng: number,
//     ) => {

//       try {

//         const response =
//           await axios.get(
//             'https://nominatim.openstreetmap.org/reverse',
//             {
//               params: {
//                 format: 'json',
//                 lat,
//                 lon: lng,
//               },

//               headers: {
//                 'User-Agent':
//                   'ReactNativeApp',
//               },
//             },
//           );

//         const address =
//           response.data
//             .display_name;

//         setCurrentAddress(
//           address,
//         );

//       } catch (error) {
//         console.log(error);
//       }
//     };

//   // SEARCH LOCATION
//   const searchLocation =
//     async (
//       text: string,
//       type: string,
//     ) => {

//       if (type === 'pickup') {
//         setPickupText(text);
//       } else {
//         setDestinationText(text);
//       }

//       setActiveInput(type);

//       if (
//         searchTimeout.current
//       ) {
//         clearTimeout(
//           searchTimeout.current,
//         );
//       }

//       if (
//         text.trim().length < 3
//       ) {
//         setSearchResults([]);

//         return;
//       }

//       searchTimeout.current =
//         setTimeout(
//           async () => {

//             try {

//               const response =
//                 await axios.get(
//                   'https://nominatim.openstreetmap.org/search',
//                   {
//                     params: {
//                       q: text,
//                       format:
//                         'json',
//                       addressdetails: 1,
//                       limit: 10,
//                     },

//                     headers: {
//                       'User-Agent':
//                         'ReactNativeApp',
//                     },
//                   },
//                 );

//               setSearchResults(
//                 response.data,
//               );

//             } catch (error) {
//               console.log(error);
//             }
//           },
//           700,
//         );
//     };

//   // BIKE ANIMATION
//   const animateBike = (
//     coordinates: any[],
//   ) => {

//     if (
//       bikeAnimationRef.current
//     ) {
//       clearInterval(
//         bikeAnimationRef.current,
//       );
//     }

//     let index = 0;

//     bikeAnimationRef.current =
//       setInterval(() => {

//         if (
//           index <
//           coordinates.length
//         ) {

//           const point =
//             coordinates[index];

//           setRiderLocation({
//             latitude: point[1],
//             longitude: point[0],
//           });

//           // SPEED
//           index = index + 10;

//         } else {

//           clearInterval(
//             bikeAnimationRef.current,
//           );
//         }

//       }, 250);
//   };

//   // GET ROUTE
//   const getRoute =
//     async (
//       startLng: number,
//       startLat: number,
//       endLng: number,
//       endLat: number,
//     ) => {

//       try {

//         const response =
//           await axios.get(
//             `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`,
//           );

//         const route =
//           response.data
//             .routes[0];

//         const coordinates =
//           route.geometry
//             .coordinates;

//         setRouteCoordinates(
//           coordinates,
//         );

//         setDistance(
//           route.distance /
//             1000,
//         );

//         setDuration(
//           route.duration / 60,
//         );

//         // START BIKE
//         animateBike(
//           coordinates,
//         );

//       } catch (error) {
//         console.log(error);
//       }
//     };

//   // SELECT LOCATION
//   const selectLocation = (
//     item: any,
//   ) => {

//     const lat =
//       parseFloat(item.lat);

//     const lng =
//       parseFloat(item.lon);

//     // PICKUP
//     if (
//       activeInput ===
//       'pickup'
//     ) {

//       setPickupLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setPickupText(
//         item.display_name,
//       );

//       if (
//         destinationLocation
//       ) {

//         getRoute(
//           lng,
//           lat,
//           destinationLocation.longitude,
//           destinationLocation.latitude,
//         );
//       }
//     }

//     // DESTINATION
//     else {

//       setDestinationLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setDestinationText(
//         item.display_name,
//       );

//       if (
//         pickupLocation
//       ) {

//         getRoute(
//           pickupLocation.longitude,
//           pickupLocation.latitude,
//           lng,
//           lat,
//         );
//       }
//     }

//     // CAMERA MOVE
//     cameraRef.current?.flyTo(
//       [lng, lat],
//       1200,
//     );

//     setSearchResults([]);
//   };

//   return (
//     <View
//       style={styles.container}>

//       <StatusBar
//         translucent
//         backgroundColor="transparent"
//         barStyle="dark-content"
//       />

//       {/* SEARCH */}
//       <View
//         style={
//           styles.searchContainer
//         }>

//         {/* PICKUP */}
//         <View
//           style={
//             styles.searchInputContainer
//           }>

//           <Text
//             style={styles.icon}>
//             📍
//           </Text>

//           <TextInput
//             placeholder="Pickup location"
//             placeholderTextColor="#666"
//             value={pickupText}
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'pickup',
//               )
//             }
//             style={
//               styles.searchInput
//             }
//           />

//         </View>

//         {/* DESTINATION */}
//         <View
//           style={[
//             styles.searchInputContainer,
//             {
//               marginTop: 10,
//             },
//           ]}>

//           <Text
//             style={styles.icon}>
//             🏁
//           </Text>

//           <TextInput
//             placeholder="Destination location"
//             placeholderTextColor="#666"
//             value={
//               destinationText
//             }
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'destination',
//               )
//             }
//             style={
//               styles.searchInput
//             }
//           />

//         </View>

//         {/* SEARCH RESULTS */}
//         {searchResults.length >
//           0 && (

//           <FlatList
//             data={
//               searchResults
//             }
//             keyExtractor={(
//               item,
//               index,
//             ) =>
//               index.toString()
//             }
//             style={
//               styles.resultList
//             }
//             keyboardShouldPersistTaps="handled"
//             renderItem={({
//               item,
//             }) => (

//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectLocation(
//                     item,
//                   )
//                 }>

//                 <Text
//                   style={
//                     styles.resultText
//                   }>
//                   {
//                     item.display_name
//                   }
//                 </Text>

//               </TouchableOpacity>
//             )}
//           />
//         )}
//       </View>

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         preferredFramesPerSecond={
//           30
//         }
//         logoEnabled={false}
//         compassEnabled={true}
//         rotateEnabled={true}
//         scrollEnabled={true}
//         zoomEnabled={true}
//         pitchEnabled={true}
//         mapStyle={
//           isSatellite
//             ? {
//                 version: 8,

//                 sources: {
//                   satellite:
//                     {
//                       type:
//                         'raster',

//                       tiles:
//                         [
//                           'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
//                         ],

//                       tileSize: 256,
//                     },
//                 },

//                 layers: [
//                   {
//                     id: 'satellite',

//                     type:
//                       'raster',

//                     source:
//                       'satellite',
//                   },
//                 ],
//               }
//             : 'https://tiles.openfreemap.org/styles/liberty'
//         }>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={14}
//         />

//         {/* ROUTE */}
//         {routeCoordinates.length >
//           0 && (

//           <MapLibreGL.ShapeSource
//             id="routeSource"
//             shape={{
//               type:
//                 'Feature',

//               properties:
//                 {},

//               geometry: {
//                 type:
//                   'LineString',

//                 coordinates:
//                   routeCoordinates,
//               },
//             }}>

//             <MapLibreGL.LineLayer
//               id="routeLayer"
//               style={{
//                 lineColor:
//                   '#007AFF',

//                 lineWidth: 6,

//                 lineOpacity: 0.9,

//                 lineCap:
//                   'round',

//                 lineJoin:
//                   'round',
//               }}
//             />

//           </MapLibreGL.ShapeSource>
//         )}

//         {/* LIVE BLUE DOT */}
//         {showLiveMarker &&
//           currentLocation && (

//             <MapLibreGL.PointAnnotation
//               id="liveLocationMarker"
//               coordinate={[
//                 currentLocation.longitude,
//                 currentLocation.latitude,
//               ]}>

//               <View
//                 style={
//                   styles.liveMarkerContainer
//                 }>

//                 <View
//                   style={
//                     styles.liveMarker
//                   }
//                 />

//               </View>

//             </MapLibreGL.PointAnnotation>
//           )}

//         {/* PICKUP */}
//         {pickupLocation && (

//           <MapLibreGL.PointAnnotation
//             id="pickupMarker"
//             draggable
//             coordinate={[
//               pickupLocation.longitude,
//               pickupLocation.latitude,
//             ]}

//             onDragEnd={async e => {

//               const coords =
//                 e.geometry.coordinates;

//               const lng =
//                 coords[0];

//               const lat =
//                 coords[1];

//               setPickupLocation({
//                 latitude: lat,
//                 longitude: lng,
//               });

//               // UPDATE SEARCHBAR
//               try {

//                 const response =
//                   await axios.get(
//                     'https://nominatim.openstreetmap.org/reverse',
//                     {
//                       params: {
//                         format: 'json',
//                         lat,
//                         lon: lng,
//                       },

//                       headers: {
//                         'User-Agent':
//                           'ReactNativeApp',
//                       },
//                     },
//                   );

//                 setPickupText(
//                   response.data.display_name,
//                 );

//               } catch (error) {
//                 console.log(error);
//               }

//               // UPDATE ROUTE
//               if (
//                 destinationLocation
//               ) {

//                 getRoute(
//                   lng,
//                   lat,
//                   destinationLocation.longitude,
//                   destinationLocation.latitude,
//                 );
//               }
//             }}>

//             <View>
//               <Text
//                 style={{
//                   fontSize: 40,
//                 }}>
//                 📍
//               </Text>
//             </View>

//           </MapLibreGL.PointAnnotation>
//         )}

//         {/* DESTINATION */}
//         {destinationLocation && (

//           <MapLibreGL.PointAnnotation
//             id="destinationMarker"
//             draggable
//             coordinate={[
//               destinationLocation.longitude,
//               destinationLocation.latitude,
//             ]}

//             onDragEnd={async e => {

//               const coords =
//                 e.geometry.coordinates;

//               const lng =
//                 coords[0];

//               const lat =
//                 coords[1];

//               setDestinationLocation({
//                 latitude: lat,
//                 longitude: lng,
//               });

//               // UPDATE SEARCHBAR
//               try {

//                 const response =
//                   await axios.get(
//                     'https://nominatim.openstreetmap.org/reverse',
//                     {
//                       params: {
//                         format: 'json',
//                         lat,
//                         lon: lng,
//                       },

//                       headers: {
//                         'User-Agent':
//                           'ReactNativeApp',
//                       },
//                     },
//                   );

//                 setDestinationText(
//                   response.data.display_name,
//                 );

//               } catch (error) {
//                 console.log(error);
//               }

//               // UPDATE ROUTE
//               if (
//                 pickupLocation
//               ) {

//                 getRoute(
//                   pickupLocation.longitude,
//                   pickupLocation.latitude,
//                   lng,
//                   lat,
//                 );
//               }
//             }}>

//             <View>
//               <Text
//                 style={{
//                   fontSize: 40,
//                 }}>
//                 🏁
//               </Text>
//             </View>

//           </MapLibreGL.PointAnnotation>
//         )}

//         {/* BIKE */}
//         {riderLocation && (

//           <MapLibreGL.MarkerView
//             id="bikeMarker"
//             coordinate={[
//               riderLocation.longitude,
//               riderLocation.latitude,
//             ]}>

//             <View>
//               <Image
//                 source={require('../assets/images/bike.gif')}
//                 style={{
//                   width: 60,
//                   height: 60,
//                   resizeMode:
//                     'contain',
//                 }}
//               />
//             </View>

//           </MapLibreGL.MarkerView>
//         )}

//       </MapLibreGL.MapView>

//       {/* SATELLITE BUTTON */}
//       <TouchableOpacity
//         style={
//           styles.satelliteButton
//         }
//         onPress={() =>
//           setIsSatellite(
//             !isSatellite,
//           )
//         }>

//         <Text
//           style={
//             styles.buttonText
//           }>
//           {isSatellite
//             ? '🗺️'
//             : '🛰️'}
//         </Text>

//       </TouchableOpacity>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={() => {

//           if (
//             currentLocation
//           ) {

//             // SHOW BLUE DOT
//             setShowLiveMarker(true);

//             // CAMERA MOVE
//             cameraRef.current?.flyTo(
//               [
//                 currentLocation.longitude,
//                 currentLocation.latitude,
//               ],
//               1200,
//             );
//           }
//         }}>

//         <Text
//           style={
//             styles.buttonText
//           }>
//           ◎
//         </Text>

//       </TouchableOpacity>

//       {/* CARD */}
//       <View
//         style={
//           styles.bottomCard
//         }>

//         <Text
//           style={styles.title}>
//           Route Details
//         </Text>

//         <Text
//           style={styles.text}>
//           Distance:
//           {' '}
//           {distance.toFixed(2)}
//           {' '}
//           km
//         </Text>

//         <Text
//           style={styles.text}>
//           Duration:
//           {' '}
//           {duration.toFixed(0)}
//           {' '}
//           min
//         </Text>

//         <Text
//           style={styles.text}>
//           Current Location:
//         </Text>

//         <Text
//           style={
//             styles.addressText
//           }>
//           {currentAddress}
//         </Text>

//       </View>

//     </View>
//   );
// }

// const styles =
//   StyleSheet.create({

//     container: {
//       flex: 1,
//     },

//     map: {
//       flex: 1,
//     },

//     searchContainer: {
//       position:
//         'absolute',

//       top: 55,

//       left: 15,

//       right: 15,

//       zIndex: 999,
//     },

//     searchInputContainer:
//       {
//         flexDirection:
//           'row',

//         alignItems:
//           'center',

//         backgroundColor:
//           '#fff',

//         borderRadius: 30,

//         height: 55,

//         paddingHorizontal: 15,

//         elevation: 8,
//       },

//     icon: {
//       fontSize: 22,

//       marginRight: 10,
//     },

//     searchInput: {
//       flex: 1,

//       fontSize: 16,

//       color: '#000',
//     },

//     resultList: {
//       backgroundColor:
//         '#fff',

//       marginTop: 8,

//       borderRadius: 20,

//       maxHeight: 250,

//       elevation: 8,
//     },

//     resultItem: {
//       padding: 15,

//       borderBottomWidth: 1,

//       borderBottomColor:
//         '#eee',
//     },

//     resultText: {
//       color: '#000',

//       fontSize: 14,
//     },

//     liveMarkerContainer: {
//       alignItems: 'center',
//       justifyContent: 'center',
//     },

//     liveMarker: {
//       width: 20,
//       height: 20,
//       borderRadius: 10,
//       backgroundColor: '#007AFF',
//       borderWidth: 4,
//       borderColor: '#fff',
//     },

//     satelliteButton: {
//       position:
//         'absolute',

//       right: 20,

//       bottom: 300,

//       width: 60,

//       height: 60,

//       borderRadius: 30,

//       backgroundColor:
//         '#fff',

//       justifyContent:
//         'center',

//       alignItems:
//         'center',

//       elevation: 8,
//     },

//     gpsButton: {
//       position:
//         'absolute',

//       right: 20,

//       bottom: 220,

//       width: 60,

//       height: 60,

//       borderRadius: 30,

//       backgroundColor:
//         '#fff',

//       justifyContent:
//         'center',

//       alignItems:
//         'center',

//       elevation: 8,
//     },

//     buttonText: {
//       fontSize: 28,
//     },

//     bottomCard: {
//       position:
//         'absolute',

//       bottom: 20,

//       left: 15,

//       right: 15,

//       backgroundColor:
//         '#fff',

//       borderRadius: 25,

//       padding: 20,

//       elevation: 10,
//     },

//     title: {
//       fontSize: 20,

//       fontWeight: '700',

//       color: '#000',

//       marginBottom: 10,
//     },

//     text: {
//       fontSize: 15,

//       color: '#333',

//       marginBottom: 6,
//     },

//     addressText: {
//       marginTop: 5,

//       color: '#555',

//       fontSize: 14,

//       lineHeight: 20,
//     },
//   });

// working in progress11 polyline route and live tracking with openstreetmap and maplibre in react native

// // MapScreen.tsx

// import React, {
//   useEffect,
//   useRef,
//   useState,
// } from 'react';

// import {
//   View,
//   StyleSheet,
//   Text,
//   PermissionsAndroid,
//   Platform,
//   TouchableOpacity,
//   TextInput,
//   FlatList,
//   ActivityIndicator,
//   StatusBar,
//   Image,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// type LocationType = {
//   latitude: number;
//   longitude: number;
// };

// export default function MapScreen() {
//   const cameraRef = useRef<any>(null);

//   const searchTimeout = useRef<any>(null);

//   const bikeAnimationRef =
//     useRef<any>(null);

//   // MAP TYPE
//   const [isSatellite, setIsSatellite] =
//     useState(false);

//   // SEARCH
//   const [pickupText, setPickupText] =
//     useState('');

//   const [
//     destinationText,
//     setDestinationText,
//   ] = useState('');

//   const [activeInput, setActiveInput] =
//     useState('pickup');

//   const [searchResults, setSearchResults] =
//     useState<any[]>([]);

//   const [isSearching, setIsSearching] =
//     useState(false);

//   // LIVE LOCATION
//   const [currentLocation, setCurrentLocation] =
//     useState<LocationType | null>(
//       null,
//     );

//   // CURRENT ADDRESS
//   const [currentAddress, setCurrentAddress] =
//     useState('');

//   // PICKUP
//   const [pickupLocation, setPickupLocation] =
//     useState<LocationType | null>(
//       null,
//     );

//   // DESTINATION
//   const [
//     destinationLocation,
//     setDestinationLocation,
//   ] = useState<LocationType | null>(
//       null,
//     );

//   // BIKE
//   const [riderLocation, setRiderLocation] =
//     useState<LocationType | null>(
//       null,
//     );

//   // ROUTE
//   const [routeCoordinates, setRouteCoordinates] =
//     useState<any[]>([]);

//   const [distance, setDistance] =
//     useState(0);

//   const [duration, setDuration] =
//     useState(0);

//   // LOCATION PERMISSION
//   useEffect(() => {
//     requestPermission();
//   }, []);

//   // LIVE LOCATION TRACKING
//   useEffect(() => {
//     let watchId: any;

//     watchId =
//       Geolocation.watchPosition(
//         position => {
//           const lat =
//             position.coords.latitude;

//           const lng =
//             position.coords.longitude;

//           const current = {
//             latitude: lat,
//             longitude: lng,
//           };

//           setCurrentLocation(current);

//           // CURRENT ADDRESS
//           getAddress(lat, lng);

//           // FIRST TIME PICKUP
//           setPickupLocation(prev => {
//             if (!prev) {
//               return current;
//             }

//             return prev;
//           });

//           setPickupText(prev => {
//             if (!prev) {
//               return 'Current Location';
//             }

//             return prev;
//           });
//         },

//         error => {
//           console.log(error);
//         },

//         {
//           enableHighAccuracy: true,
//           distanceFilter: 10,
//           interval: 5000,
//           fastestInterval: 4000,
//         },
//       );

//     return () => {
//       if (watchId) {
//         Geolocation.clearWatch(watchId);
//       }

//       if (
//         bikeAnimationRef.current
//       ) {
//         clearInterval(
//           bikeAnimationRef.current,
//         );
//       }
//     };
//   }, []);

//   // LOCATION PERMISSION
//   const requestPermission =
//     async () => {
//       try {
//         if (
//           Platform.OS === 'android'
//         ) {
//           const granted =
//             await PermissionsAndroid.request(
//               PermissionsAndroid
//                 .PERMISSIONS
//                 .ACCESS_FINE_LOCATION,
//             );

//           if (
//             granted ===
//             PermissionsAndroid
//               .RESULTS.GRANTED
//           ) {
//             getCurrentLocation();
//           }
//         } else {
//           getCurrentLocation();
//         }
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   // GET CURRENT LOCATION
//   const getCurrentLocation =
//     () => {
//       Geolocation.getCurrentPosition(
//         position => {
//           const lat =
//             position.coords.latitude;

//           const lng =
//             position.coords.longitude;

//           const current = {
//             latitude: lat,
//             longitude: lng,
//           };

//           setCurrentLocation(current);

//           setPickupLocation(current);

//           // GET ADDRESS
//           getAddress(lat, lng);

//           // FIRST LOAD CAMERA
//           cameraRef.current?.flyTo(
//             [lng, lat],
//             1500,
//           );
//         },

//         error => {
//           console.log(error);
//         },

//         {
//           enableHighAccuracy: true,
//           timeout: 15000,
//           maximumAge: 10000,
//         },
//       );
//     };

//   // GET ADDRESS
//   const getAddress =
//     async (
//       lat: number,
//       lng: number,
//     ) => {
//       try {
//         const response =
//           await axios.get(
//             'https://nominatim.openstreetmap.org/reverse',
//             {
//               params: {
//                 format: 'json',
//                 lat,
//                 lon: lng,
//               },

//               headers: {
//                 'User-Agent':
//                   'ReactNativeApp',
//               },
//             },
//           );

//         const address =
//           response.data
//             .display_name;

//         setCurrentAddress(
//           address,
//         );
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   // SEARCH LOCATION
//   const searchLocation =
//     async (
//       text: string,
//       type: string,
//     ) => {
//       if (type === 'pickup') {
//         setPickupText(text);
//       } else {
//         setDestinationText(text);
//       }

//       setActiveInput(type);

//       if (
//         searchTimeout.current
//       ) {
//         clearTimeout(
//           searchTimeout.current,
//         );
//       }

//       if (
//         text.trim().length < 3
//       ) {
//         setSearchResults([]);

//         return;
//       }

//       searchTimeout.current =
//         setTimeout(
//           async () => {
//             try {
//               setIsSearching(true);

//               const response =
//                 await axios.get(
//                   'https://nominatim.openstreetmap.org/search',
//                   {
//                     params: {
//                       q: text,
//                       format:
//                         'json',
//                       addressdetails: 1,
//                       limit: 10,
//                     },

//                     headers: {
//                       'User-Agent':
//                         'ReactNativeApp',
//                     },
//                   },
//                 );

//               setSearchResults(
//                 response.data,
//               );
//             } catch (error) {
//               console.log(
//                 error,
//               );
//             } finally {
//               setIsSearching(
//                 false,
//               );
//             }
//           },
//           700,
//         );
//     };

//   // BIKE ANIMATION
//   const animateBike = (
//     coordinates: any[],
//   ) => {
//     if (
//       bikeAnimationRef.current
//     ) {
//       clearInterval(
//         bikeAnimationRef.current,
//       );
//     }

//     let index = 0;

//     bikeAnimationRef.current =
//       setInterval(() => {
//         if (
//           index <
//           coordinates.length
//         ) {
//           const point =
//             coordinates[index];

//           setRiderLocation({
//             latitude: point[1],
//             longitude: point[0],
//           });

//           // SPEED
//           index = index + 10;
//         } else {
//           clearInterval(
//             bikeAnimationRef.current,
//           );
//         }
//       }, 250);
//   };

//   // GET ROUTE
//   const getRoute =
//     async (
//       startLng: number,
//       startLat: number,
//       endLng: number,
//       endLat: number,
//     ) => {
//       try {
//         const response =
//           await axios.get(
//             `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`,
//           );

//         const route =
//           response.data
//             .routes[0];

//         const coordinates =
//           route.geometry
//             .coordinates;

//         setRouteCoordinates(
//           coordinates,
//         );

//         setDistance(
//           route.distance /
//             1000,
//         );

//         setDuration(
//           route.duration / 60,
//         );

//         // START BIKE
//         animateBike(
//           coordinates,
//         );
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   // SELECT LOCATION
//   const selectLocation = (
//     item: any,
//   ) => {
//     const lat = parseFloat(
//       item.lat,
//     );

//     const lng = parseFloat(
//       item.lon,
//     );

//     // PICKUP
//     if (
//       activeInput ===
//       'pickup'
//     ) {
//       setPickupLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setPickupText(
//         item.display_name,
//       );

//       if (
//         destinationLocation
//       ) {
//         getRoute(
//           lng,
//           lat,
//           destinationLocation.longitude,
//           destinationLocation.latitude,
//         );
//       }
//     }

//     // DESTINATION
//     else {
//       setDestinationLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setDestinationText(
//         item.display_name,
//       );

//       if (
//         pickupLocation
//       ) {
//         getRoute(
//           pickupLocation.longitude,
//           pickupLocation.latitude,
//           lng,
//           lat,
//         );
//       }
//     }

//     // CAMERA MOVE
//     cameraRef.current?.flyTo(
//       [lng, lat],
//       1200,
//     );

//     setSearchResults([]);
//   };

//   return (
//     <View
//       style={styles.container}>
//       <StatusBar
//         translucent
//         backgroundColor="transparent"
//         barStyle="dark-content"
//       />

//       {/* SEARCH */}
//       <View
//         style={
//           styles.searchContainer
//         }>
//         {/* PICKUP */}
//         <View
//           style={
//             styles.searchInputContainer
//           }>
//           <Text
//             style={styles.icon}>
//             📍
//           </Text>

//           <TextInput
//             placeholder="Pickup location"
//             placeholderTextColor="#666"
//             value={pickupText}
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'pickup',
//               )
//             }
//             style={
//               styles.searchInput
//             }
//           />
//         </View>

//         {/* DESTINATION */}
//         <View
//           style={[
//             styles.searchInputContainer,
//             {
//               marginTop: 10,
//             },
//           ]}>
//           <Text
//             style={styles.icon}>
//             🏁
//           </Text>

//           <TextInput
//             placeholder="Destination location"
//             placeholderTextColor="#666"
//             value={
//               destinationText
//             }
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'destination',
//               )
//             }
//             style={
//               styles.searchInput
//             }
//           />

//           {isSearching && (
//             <ActivityIndicator
//               size="small"
//               color="#007AFF"
//             />
//           )}
//         </View>

//         {/* SEARCH RESULTS */}
//         {searchResults.length >
//           0 && (
//           <FlatList
//             data={
//               searchResults
//             }
//             keyExtractor={(
//               item,
//               index,
//             ) =>
//               index.toString()
//             }
//             style={
//               styles.resultList
//             }
//             keyboardShouldPersistTaps="handled"
//             renderItem={({
//               item,
//             }) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectLocation(
//                     item,
//                   )
//                 }>
//                 <Text
//                   style={
//                     styles.resultText
//                   }>
//                   {
//                     item.display_name
//                   }
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         )}
//       </View>

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         preferredFramesPerSecond={
//           30
//         }
//         logoEnabled={false}
//         compassEnabled={true}
//         rotateEnabled={true}
//         scrollEnabled={true}
//         zoomEnabled={true}
//         pitchEnabled={true}
//         mapStyle={
//           isSatellite
//             ? {
//                 version: 8,

//                 sources: {
//                   satellite:
//                     {
//                       type:
//                         'raster',

//                       tiles:
//                         [
//                           'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
//                         ],

//                       tileSize: 256,
//                     },
//                 },

//                 layers: [
//                   {
//                     id: 'satellite',

//                     type:
//                       'raster',

//                     source:
//                       'satellite',
//                   },
//                 ],
//               }
//             : 'https://tiles.openfreemap.org/styles/liberty'
//         }>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={14}
//         />

//         {/* ROUTE */}
//         {routeCoordinates.length >
//           0 && (
//           <MapLibreGL.ShapeSource
//             id="routeSource"
//             shape={{
//               type:
//                 'Feature',

//               properties:
//                 {},

//               geometry: {
//                 type:
//                   'LineString',

//                 coordinates:
//                   routeCoordinates,
//               },
//             }}>
//             <MapLibreGL.LineLayer
//               id="routeLayer"
//               style={{
//                 lineColor:
//                   '#007AFF',

//                 lineWidth: 6,

//                 lineOpacity: 0.9,

//                 lineCap:
//                   'round',

//                 lineJoin:
//                   'round',
//               }}
//             />
//           </MapLibreGL.ShapeSource>
//         )}

//         {/* PICKUP */}
//         {pickupLocation && (
//           <MapLibreGL.PointAnnotation
//             id="pickupMarker"
//             draggable
//             coordinate={[
//               pickupLocation.longitude,
//               pickupLocation.latitude,
//             ]}
//             onDragEnd={e => {
//               const coords =
//                 e.geometry
//                   .coordinates;

//               const lng =
//                 coords[0];

//               const lat =
//                 coords[1];

//               setPickupLocation({
//                 latitude: lat,
//                 longitude: lng,
//               });

//               if (
//                 destinationLocation
//               ) {
//                 getRoute(
//                   lng,
//                   lat,
//                   destinationLocation.longitude,
//                   destinationLocation.latitude,
//                 );
//               }
//             }}>
//             <View>
//               <Text
//                 style={{
//                   fontSize: 40,
//                 }}>
//                 📍
//               </Text>
//             </View>
//           </MapLibreGL.PointAnnotation>
//         )}

//         {/* DESTINATION */}
//         {destinationLocation && (
//           <MapLibreGL.PointAnnotation
//             id="destinationMarker"
//             draggable
//             coordinate={[
//               destinationLocation.longitude,
//               destinationLocation.latitude,
//             ]}
//             onDragEnd={e => {
//               const coords =
//                 e.geometry
//                   .coordinates;

//               const lng =
//                 coords[0];

//               const lat =
//                 coords[1];

//               setDestinationLocation(
//                 {
//                   latitude:
//                     lat,

//                   longitude:
//                     lng,
//                 },
//               );

//               if (
//                 pickupLocation
//               ) {
//                 getRoute(
//                   pickupLocation.longitude,
//                   pickupLocation.latitude,
//                   lng,
//                   lat,
//                 );
//               }
//             }}>
//             <View>
//               <Text
//                 style={{
//                   fontSize: 40,
//                 }}>
//                 🏁
//               </Text>
//             </View>
//           </MapLibreGL.PointAnnotation>
//         )}

//         {/* BIKE */}
//         {riderLocation && (
//           <MapLibreGL.MarkerView
//             id="bikeMarker"
//             coordinate={[
//               riderLocation.longitude,
//               riderLocation.latitude,
//             ]}>
//             <View>
//               <Image
//                 source={require('../assets/images/bike.gif')}
//                 style={{
//                   width: 60,
//                   height: 60,
//                   resizeMode:
//                     'contain',
//                 }}
//               />
//             </View>
//           </MapLibreGL.MarkerView>
//         )}
//       </MapLibreGL.MapView>

//       {/* SATELLITE BUTTON */}
//       {/* <TouchableOpacity
//         style={
//           styles.satelliteButton
//         }
//         onPress={() =>
//           setIsSatellite(
//             !isSatellite,
//           )
//         }>
//         <Text
//           style={
//             styles.buttonText
//           }>
//           {isSatellite
//             ? '🗺️'
//             : '🛰️'}
//         </Text>
//       </TouchableOpacity> */}

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={() => {
//           if (
//             currentLocation
//           ) {
//             cameraRef.current?.flyTo(
//               [
//                 currentLocation.longitude,
//                 currentLocation.latitude,
//               ],
//               1200,
//             );
//           }
//         }}>
//         <Text
//           style={
//             styles.buttonText
//           }>
//           ◎
//         </Text>
//       </TouchableOpacity>

//       {/* CARD */}
//       <View
//         style={
//           styles.bottomCard
//         }>

//         <Text
//           style={styles.title}>
//           Route Details
//         </Text>

//         <Text
//           style={styles.text}>
//           Distance:
//           {' '}
//           {distance.toFixed(
//             2,
//           )}
//           {' '}
//           km
//         </Text>

//         <Text
//           style={styles.text}>
//           Duration:
//           {' '}
//           {duration.toFixed(
//             0,
//           )}
//           {' '}
//           min
//         </Text>

//         <Text
//           style={styles.text}>
//           Current Location:
//         </Text>

//         <Text
//           style={
//             styles.addressText
//           }>
//           {currentAddress}
//         </Text>

//       </View>
//     </View>
//   );
// }

// const styles =
//   StyleSheet.create({
//     container: {
//       flex: 1,
//     },

//     map: {
//       flex: 1,
//     },

//     searchContainer: {
//       position:
//         'absolute',

//       top: 55,

//       left: 15,

//       right: 15,

//       zIndex: 999,
//     },

//     searchInputContainer:
//       {
//         flexDirection:
//           'row',

//         alignItems:
//           'center',

//         backgroundColor:
//           '#fff',

//         borderRadius: 30,

//         height: 55,

//         paddingHorizontal: 15,

//         elevation: 8,
//       },

//     icon: {
//       fontSize: 22,

//       marginRight: 10,
//     },

//     searchInput: {
//       flex: 1,

//       fontSize: 16,

//       color: '#000',
//     },

//     resultList: {
//       backgroundColor:
//         '#fff',

//       marginTop: 8,

//       borderRadius: 20,

//       maxHeight: 250,

//       elevation: 8,
//     },

//     resultItem: {
//       padding: 15,

//       borderBottomWidth: 1,

//       borderBottomColor:
//         '#eee',
//     },

//     resultText: {
//       color: '#000',

//       fontSize: 14,
//     },

//     satelliteButton: {
//       position:
//         'absolute',

//       right: 20,

//       bottom: 300,

//       width: 60,

//       height: 60,

//       borderRadius: 30,

//       backgroundColor:
//         '#fff',

//       justifyContent:
//         'center',

//       alignItems:
//         'center',

//       elevation: 8,
//     },

//     gpsButton: {
//       position:
//         'absolute',

//       right: 20,

//       bottom: 220,

//       width: 60,

//       height: 60,

//       borderRadius: 30,

//       backgroundColor:
//         '#fff',

//       justifyContent:
//         'center',

//       alignItems:
//         'center',

//       elevation: 8,
//     },

//     buttonText: {
//       fontSize: 28,
//     },

//     bottomCard: {
//       position:
//         'absolute',

//       bottom: 20,

//       left: 15,

//       right: 15,

//       backgroundColor:
//         '#fff',

//       borderRadius: 25,

//       padding: 20,

//       elevation: 10,
//     },

//     title: {
//       fontSize: 20,

//       fontWeight: '700',

//       color: '#000',

//       marginBottom: 10,
//     },

//     text: {
//       fontSize: 15,

//       color: '#333',

//       marginBottom: 6,
//     },

//     addressText: {
//       marginTop: 5,

//       color: '#555',

//       fontSize: 14,

//       lineHeight: 20,
//     },
//   });

// working in progress11 polyline route and live tracking with openstreetmap and maplibre in react native

// // MapScreen.tsx

// import React, {
//   useEffect,
//   useRef,
//   useState,
// } from 'react';

// import {
//   View,
//   StyleSheet,
//   Text,
//   PermissionsAndroid,
//   Platform,
//   TouchableOpacity,
//   TextInput,
//   FlatList,
//   ActivityIndicator,
//   StatusBar,
//   Image,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// type LocationType = {
//   latitude: number;
//   longitude: number;
// };

// export default function MapScreen() {
//   const cameraRef = useRef<any>(null);

//   const searchTimeout = useRef<any>(null);

//   const bikeAnimationRef =
//     useRef<any>(null);

//   // MAP MODE
//   const [isSatellite, setIsSatellite] =
//     useState(false);

//   // SEARCH
//   const [pickupText, setPickupText] =
//     useState('');

//   const [
//     destinationText,
//     setDestinationText,
//   ] = useState('');

//   const [activeInput, setActiveInput] =
//     useState('pickup');

//   const [searchResults, setSearchResults] =
//     useState<any[]>([]);

//   const [isSearching, setIsSearching] =
//     useState(false);

//   // LIVE LOCATION
//   const [currentLocation, setCurrentLocation] =
//     useState<LocationType | null>(
//       null,
//     );

//   // PICKUP
//   const [pickupLocation, setPickupLocation] =
//     useState<LocationType | null>(
//       null,
//     );

//   // DESTINATION
//   const [
//     destinationLocation,
//     setDestinationLocation,
//   ] = useState<LocationType | null>(
//       null,
//     );

//   // BIKE
//   const [riderLocation, setRiderLocation] =
//     useState<LocationType | null>(
//       null,
//     );

//   // ROUTE
//   const [routeCoordinates, setRouteCoordinates] =
//     useState<any[]>([]);

//   const [distance, setDistance] =
//     useState(0);

//   const [duration, setDuration] =
//     useState(0);

//   // LOCATION PERMISSION
//   useEffect(() => {
//     requestPermission();
//   }, []);

//   // LIVE LOCATION TRACKING
//   useEffect(() => {
//     let watchId: any;

//     watchId =
//       Geolocation.watchPosition(
//         position => {
//           const lat =
//             position.coords.latitude;

//           const lng =
//             position.coords.longitude;

//           const current = {
//             latitude: lat,
//             longitude: lng,
//           };

//           setCurrentLocation(current);

//           // FIRST TIME PICKUP
//           setPickupLocation(prev => {
//             if (!prev) {
//               return current;
//             }

//             return prev;
//           });

//           setPickupText(prev => {
//             if (!prev) {
//               return 'Current Location';
//             }

//             return prev;
//           });
//         },

//         error => {
//           console.log(error);
//         },

//         {
//           enableHighAccuracy: true,
//           distanceFilter: 10,
//           interval: 5000,
//           fastestInterval: 4000,
//         },
//       );

//     return () => {
//       if (watchId) {
//         Geolocation.clearWatch(watchId);
//       }

//       if (
//         bikeAnimationRef.current
//       ) {
//         clearInterval(
//           bikeAnimationRef.current,
//         );
//       }
//     };
//   }, []);

//   // LOCATION PERMISSION
//   const requestPermission =
//     async () => {
//       try {
//         if (
//           Platform.OS === 'android'
//         ) {
//           const granted =
//             await PermissionsAndroid.request(
//               PermissionsAndroid
//                 .PERMISSIONS
//                 .ACCESS_FINE_LOCATION,
//             );

//           if (
//             granted ===
//             PermissionsAndroid
//               .RESULTS.GRANTED
//           ) {
//             getCurrentLocation();
//           }
//         } else {
//           getCurrentLocation();
//         }
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   // GET CURRENT LOCATION
//   const getCurrentLocation =
//     () => {
//       Geolocation.getCurrentPosition(
//         position => {
//           const lat =
//             position.coords.latitude;

//           const lng =
//             position.coords.longitude;

//           const current = {
//             latitude: lat,
//             longitude: lng,
//           };

//           setCurrentLocation(current);

//           setPickupLocation(current);

//           // FIRST LOAD CAMERA
//           cameraRef.current?.flyTo(
//             [lng, lat],
//             1500,
//           );
//         },

//         error => {
//           console.log(error);
//         },

//         {
//           enableHighAccuracy: true,
//           timeout: 15000,
//           maximumAge: 10000,
//         },
//       );
//     };

//   // SEARCH LOCATION
//   const searchLocation =
//     async (
//       text: string,
//       type: string,
//     ) => {
//       if (type === 'pickup') {
//         setPickupText(text);
//       } else {
//         setDestinationText(text);
//       }

//       setActiveInput(type);

//       if (
//         searchTimeout.current
//       ) {
//         clearTimeout(
//           searchTimeout.current,
//         );
//       }

//       if (
//         text.trim().length < 3
//       ) {
//         setSearchResults([]);

//         return;
//       }

//       searchTimeout.current =
//         setTimeout(
//           async () => {
//             try {
//               setIsSearching(true);

//               const response =
//                 await axios.get(
//                   'https://nominatim.openstreetmap.org/search',
//                   {
//                     params: {
//                       q: text,
//                       format:
//                         'json',
//                       addressdetails: 1,
//                       limit: 10,
//                     },

//                     headers: {
//                       'User-Agent':
//                         'ReactNativeApp',
//                     },
//                   },
//                 );

//               setSearchResults(
//                 response.data,
//               );
//             } catch (error) {
//               console.log(
//                 error,
//               );
//             } finally {
//               setIsSearching(
//                 false,
//               );
//             }
//           },
//           700,
//         );
//     };

//   // BIKE ANIMATION
//   const animateBike = (
//     coordinates: any[],
//   ) => {
//     if (
//       bikeAnimationRef.current
//     ) {
//       clearInterval(
//         bikeAnimationRef.current,
//       );
//     }

//     let index = 0;

//     bikeAnimationRef.current =
//       setInterval(() => {
//         if (
//           index <
//           coordinates.length
//         ) {
//           const point =
//             coordinates[index];

//           setRiderLocation({
//             latitude: point[1],
//             longitude: point[0],
//           });

//           // FASTER MOVE
//           index = index + 8;
//         } else {
//           clearInterval(
//             bikeAnimationRef.current,
//           );
//         }
//       }, 400);
//   };

//   // GET ROUTE
//   const getRoute =
//     async (
//       startLng: number,
//       startLat: number,
//       endLng: number,
//       endLat: number,
//     ) => {
//       try {
//         const response =
//           await axios.get(
//             `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`,
//           );

//         const route =
//           response.data
//             .routes[0];

//         const coordinates =
//           route.geometry
//             .coordinates;

//         setRouteCoordinates(
//           coordinates,
//         );

//         setDistance(
//           route.distance /
//             1000,
//         );

//         setDuration(
//           route.duration / 60,
//         );

//         // START BIKE
//         animateBike(
//           coordinates,
//         );
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   // SELECT LOCATION
//   const selectLocation = (
//     item: any,
//   ) => {
//     const lat = parseFloat(
//       item.lat,
//     );

//     const lng = parseFloat(
//       item.lon,
//     );

//     // PICKUP
//     if (
//       activeInput ===
//       'pickup'
//     ) {
//       setPickupLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setPickupText(
//         item.display_name,
//       );

//       // UPDATE ROUTE
//       if (
//         destinationLocation
//       ) {
//         getRoute(
//           lng,
//           lat,
//           destinationLocation.longitude,
//           destinationLocation.latitude,
//         );
//       }
//     }

//     // DESTINATION
//     else {
//       setDestinationLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setDestinationText(
//         item.display_name,
//       );

//       if (
//         pickupLocation
//       ) {
//         getRoute(
//           pickupLocation.longitude,
//           pickupLocation.latitude,
//           lng,
//           lat,
//         );
//       }
//     }

//     // CAMERA MOVE ONLY SEARCH
//     cameraRef.current?.flyTo(
//       [lng, lat],
//       1200,
//     );

//     setSearchResults([]);
//   };

//   return (
//     <View
//       style={styles.container}>
//       <StatusBar
//         translucent
//         backgroundColor="transparent"
//         barStyle="dark-content"
//       />

//       {/* SEARCH */}
//       <View
//         style={
//           styles.searchContainer
//         }>
//         {/* PICKUP */}
//         <View
//           style={
//             styles.searchInputContainer
//           }>
//           <Text
//             style={styles.icon}>
//             📍
//           </Text>

//           <TextInput
//             placeholder="Pickup location"
//             placeholderTextColor="#666"
//             value={pickupText}
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'pickup',
//               )
//             }
//             style={
//               styles.searchInput
//             }
//           />
//         </View>

//         {/* DESTINATION */}
//         <View
//           style={[
//             styles.searchInputContainer,
//             {
//               marginTop: 10,
//             },
//           ]}>
//           <Text
//             style={styles.icon}>
//             📍
//           </Text>

//           <TextInput
//             placeholder="Destination location"
//             placeholderTextColor="#666"
//             value={
//               destinationText
//             }
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'destination',
//               )
//             }
//             style={
//               styles.searchInput
//             }
//           />

//           {isSearching && (
//             <ActivityIndicator
//               size="small"
//               color="#007AFF"
//             />
//           )}
//         </View>

//         {/* SEARCH RESULTS */}
//         {searchResults.length >
//           0 && (
//           <FlatList
//             data={
//               searchResults
//             }
//             keyExtractor={(
//               item,
//               index,
//             ) =>
//               index.toString()
//             }
//             style={
//               styles.resultList
//             }
//             keyboardShouldPersistTaps="handled"
//             renderItem={({
//               item,
//             }) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectLocation(
//                     item,
//                   )
//                 }>
//                 <Text
//                   style={
//                     styles.resultText
//                   }>
//                   {
//                     item.display_name
//                   }
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         )}
//       </View>

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         preferredFramesPerSecond={
//           30
//         }
//         logoEnabled={false}
//         compassEnabled={true}
//         rotateEnabled={true}
//         scrollEnabled={true}
//         zoomEnabled={true}
//         pitchEnabled={true}
//         mapStyle={
//           isSatellite
//             ? {
//                 version: 8,

//                 sources: {
//                   satellite:
//                     {
//                       type:
//                         'raster',

//                       tiles:
//                         [
//                           'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
//                         ],

//                       tileSize: 256,
//                     },
//                 },

//                 layers: [
//                   {
//                     id: 'satellite',

//                     type:
//                       'raster',

//                     source:
//                       'satellite',
//                   },
//                 ],
//               }
//             : 'https://tiles.openfreemap.org/styles/liberty'
//         }>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={14}
//         />

//         {/* ROUTE */}
//         {routeCoordinates.length >
//           0 && (
//           <MapLibreGL.ShapeSource
//             id="routeSource"
//             shape={{
//               type:
//                 'Feature',

//               properties:
//                 {},

//               geometry: {
//                 type:
//                   'LineString',

//                 coordinates:
//                   routeCoordinates,
//               },
//             }}>
//             <MapLibreGL.LineLayer
//               id="routeLayer"
//               style={{
//                 lineColor:
//                   '#007AFF',

//                 lineWidth: 6,

//                 lineOpacity: 0.9,

//                 lineCap:
//                   'round',

//                 lineJoin:
//                   'round',
//               }}
//             />
//           </MapLibreGL.ShapeSource>
//         )}

//         {/* PICKUP */}
//         {pickupLocation && (📍
//           <MapLibreGL.PointAnnotation
//             id="pickupMarker"
//             draggable
//             coordinate={[
//               pickupLocation.longitude,
//               pickupLocation.latitude,
//             ]}
//             onDragEnd={e => {
//               const coords =
//                 e.geometry
//                   .coordinates;

//               const lng =
//                 coords[0];

//               const lat =
//                 coords[1];

//               setPickupLocation({
//                 latitude: lat,
//                 longitude: lng,
//               });

//               if (
//                 destinationLocation
//               ) {
//                 getRoute(
//                   lng,
//                   lat,
//                   destinationLocation.longitude,
//                   destinationLocation.latitude,
//                 );
//               }
//             }}>
//             <View>
//               <Text
//                 style={{
//                   fontSize: 40,
//                 }}>
//                 📍
//               </Text>
//             </View>
//           </MapLibreGL.PointAnnotation>
//         )}

//         {/* DESTINATION */}
//         {destinationLocation && (
//           <MapLibreGL.PointAnnotation
//             id="destinationMarker"
//             draggable
//             coordinate={[
//               destinationLocation.longitude,
//               destinationLocation.latitude,
//             ]}
//             onDragEnd={e => {
//               const coords =
//                 e.geometry
//                   .coordinates;

//               const lng =
//                 coords[0];

//               const lat =
//                 coords[1];

//               setDestinationLocation(
//                 {
//                   latitude:
//                     lat,

//                   longitude:
//                     lng,
//                 },
//               );

//               if (
//                 pickupLocation
//               ) {
//                 getRoute(
//                   pickupLocation.longitude,
//                   pickupLocation.latitude,
//                   lng,
//                   lat,
//                 );
//               }
//             }}>
//             <View>
//               <Text
//                 style={{
//                   fontSize: 40,
//                 }}>
//                 📍
//               </Text>
//             </View>
//           </MapLibreGL.PointAnnotation>
//         )}

//         {/* BIKE */}
//         {riderLocation && (
//           <MapLibreGL.MarkerView
//             id="bikeMarker"
//             coordinate={[
//               riderLocation.longitude,
//               riderLocation.latitude,
//             ]}>
//             <View>
//               <Image
//                 source={require('../assets/images/bike.gif')}
//                 style={{
//                   width: 80,
//                   height: 80,
//                   resizeMode:
//                     'contain',
//                 }}
//               />
//             </View>
//           </MapLibreGL.MarkerView>
//         )}
//       </MapLibreGL.MapView>

//       {/* SATELLITE BUTTON */}
//       <TouchableOpacity
//         style={
//           styles.satelliteButton
//         }
//         onPress={() =>
//           setIsSatellite(
//             !isSatellite,
//           )
//         }>
//         <Text
//           style={
//             styles.buttonText
//           }>
//           {isSatellite
//             ? '🗺️'
//             : '🛰️'}
//         </Text>
//       </TouchableOpacity>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={() => {
//           if (
//             currentLocation
//           ) {
//             cameraRef.current?.flyTo(
//               [
//                 currentLocation.longitude,
//                 currentLocation.latitude,
//               ],
//               1200,
//             );
//           }
//         }}>
//         <Text
//           style={
//             styles.buttonText
//           }>
//           ◎
//         </Text>
//       </TouchableOpacity>

//       {/* CARD */}
//       <View
//         style={
//           styles.bottomCard
//         }>
//         <Text
//           style={styles.title}>
//           Route Details
//         </Text>

//         <Text
//           style={styles.text}>
//           Distance:
//           {' '}
//           {distance.toFixed(
//             2,
//           )}{' '}
//           km
//         </Text>

//         <Text
//           style={styles.text}>
//           Duration:
//           {' '}
//           {duration.toFixed(
//             0,
//           )}{' '}
//           min
//         </Text>

//         <Text
//           style={styles.text}>
//           Live Latitude:
//           {' '}
//           {
//             currentLocation?.latitude
//           }
//         </Text>

//         <Text
//           style={styles.text}>
//           Live Longitude:
//           {' '}
//           {
//             currentLocation?.longitude
//           }
//         </Text>
//       </View>
//     </View>
//   );
// }

// const styles =
//   StyleSheet.create({
//     container: {
//       flex: 1,
//     },

//     map: {
//       flex: 1,
//     },

//     searchContainer: {
//       position:
//         'absolute',

//       top: 55,

//       left: 15,

//       right: 15,

//       zIndex: 999,
//     },

//     searchInputContainer:
//       {
//         flexDirection:
//           'row',

//         alignItems:
//           'center',

//         backgroundColor:
//           '#fff',

//         borderRadius: 30,

//         height: 55,

//         paddingHorizontal: 15,

//         elevation: 8,
//       },

//     icon: {
//       fontSize: 22,

//       marginRight: 10,
//     },

//     searchInput: {
//       flex: 1,

//       fontSize: 16,

//       color: '#000',
//     },

//     resultList: {
//       backgroundColor:
//         '#fff',

//       marginTop: 8,

//       borderRadius: 20,

//       maxHeight: 250,

//       elevation: 8,
//     },

//     resultItem: {
//       padding: 15,

//       borderBottomWidth: 1,

//       borderBottomColor:
//         '#eee',
//     },

//     resultText: {
//       color: '#000',

//       fontSize: 14,
//     },

//     satelliteButton: {
//       position:
//         'absolute',

//       right: 20,

//       bottom: 300,

//       width: 60,

//       height: 60,

//       borderRadius: 30,

//       backgroundColor:
//         '#fff',

//       justifyContent:
//         'center',

//       alignItems:
//         'center',

//       elevation: 8,
//     },

//     gpsButton: {
//       position:
//         'absolute',

//       right: 20,

//       bottom: 220,

//       width: 60,

//       height: 60,

//       borderRadius: 30,

//       backgroundColor:
//         '#fff',

//       justifyContent:
//         'center',

//       alignItems:
//         'center',

//       elevation: 8,
//     },

//     buttonText: {
//       fontSize: 28,
//     },

//     bottomCard: {
//       position:
//         'absolute',

//       bottom: 20,

//       left: 15,

//       right: 15,

//       backgroundColor:
//         '#fff',

//       borderRadius: 25,

//       padding: 20,

//       elevation: 10,
//     },

//     title: {
//       fontSize: 20,

//       fontWeight: '700',

//       color: '#000',

//       marginBottom: 10,
//     },

//     text: {
//       fontSize: 15,

//       color: '#333',

//       marginBottom: 6,
//     },
//   });

// working in progress11 polyline route and live tracking with openstreetmap and maplibre in react native

// // MapScreen.tsx

// import React, {
//   useEffect,
//   useRef,
//   useState,
// } from 'react';

// import {
//   View,
//   StyleSheet,
//   Text,
//   PermissionsAndroid,
//   Platform,
//   TouchableOpacity,
//   TextInput,
//   FlatList,
//   ActivityIndicator,
//   StatusBar,
//   Image,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// type LocationType = {
//   latitude: number;
//   longitude: number;
// };

// export default function MapScreen() {
//   const cameraRef = useRef<any>(null);

//   const searchTimeout = useRef<any>(null);

//   const bikeAnimationRef =
//     useRef<any>(null);

//   // MAP TYPE
//   const [isSatellite, setIsSatellite] =
//     useState(false);

//   // SEARCH
//   const [pickupText, setPickupText] =
//     useState('');

//   const [
//     destinationText,
//     setDestinationText,
//   ] = useState('');

//   const [activeInput, setActiveInput] =
//     useState('pickup');

//   const [searchResults, setSearchResults] =
//     useState<any[]>([]);

//   const [isSearching, setIsSearching] =
//     useState(false);

//   // LIVE LOCATION
//   const [currentLocation, setCurrentLocation] =
//     useState<LocationType | null>(
//       null,
//     );

//   // PICKUP
//   const [pickupLocation, setPickupLocation] =
//     useState<LocationType | null>(
//       null,
//     );

//   // DESTINATION
//   const [
//     destinationLocation,
//     setDestinationLocation,
//   ] = useState<LocationType | null>(
//     null,
//   );

//   // BIKE
//   const [riderLocation, setRiderLocation] =
//     useState<LocationType | null>(
//       null,
//     );

//   // ROUTE
//   const [routeCoordinates, setRouteCoordinates] =
//     useState<any[]>([]);

//   const [distance, setDistance] =
//     useState(0);

//   const [duration, setDuration] =
//     useState(0);

//   // LOCATION PERMISSION
//   useEffect(() => {
//     requestPermission();
//   }, []);

//   // LIVE LOCATION
//   useEffect(() => {
//     let watchId: any;

//     watchId =
//       Geolocation.watchPosition(
//         position => {
//           const lat =
//             position.coords.latitude;

//           const lng =
//             position.coords.longitude;

//           const current = {
//             latitude: lat,
//             longitude: lng,
//           };

//           setCurrentLocation(current);

//           // FIRST TIME ONLY
//           setPickupLocation(prev => {
//             if (!prev) {
//               return current;
//             }

//             return prev;
//           });

//           setPickupText(prev => {
//             if (!prev) {
//               return 'Current Location';
//             }

//             return prev;
//           });
//         },

//         error => {
//           console.log(error);
//         },

//         {
//           enableHighAccuracy: true,
//           distanceFilter: 10,
//           interval: 5000,
//           fastestInterval: 4000,
//         },
//       );

//     return () => {
//       if (watchId) {
//         Geolocation.clearWatch(watchId);
//       }
//     };
//   }, []);

//   // LOCATION PERMISSION
//   const requestPermission =
//     async () => {
//       try {
//         if (
//           Platform.OS === 'android'
//         ) {
//           const granted =
//             await PermissionsAndroid.request(
//               PermissionsAndroid
//                 .PERMISSIONS
//                 .ACCESS_FINE_LOCATION,
//             );

//           if (
//             granted ===
//             PermissionsAndroid
//               .RESULTS.GRANTED
//           ) {
//             getCurrentLocation();
//           }
//         } else {
//           getCurrentLocation();
//         }
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   // GET CURRENT LOCATION
//   const getCurrentLocation =
//     () => {
//       Geolocation.getCurrentPosition(
//         position => {
//           const lat =
//             position.coords.latitude;

//           const lng =
//             position.coords.longitude;

//           const current = {
//             latitude: lat,
//             longitude: lng,
//           };

//           setCurrentLocation(current);

//           setPickupLocation(current);

//           // FIRST TIME CAMERA
//           cameraRef.current?.setCamera(
//             {
//               centerCoordinate: [
//                 lng,
//                 lat,
//               ],

//               zoomLevel: 15,

//               animationDuration: 1500,
//             },
//           );
//         },

//         error => {
//           console.log(error);
//         },

//         {
//           enableHighAccuracy: true,
//           timeout: 15000,
//           maximumAge: 10000,
//         },
//       );
//     };

//   // SEARCH LOCATION
//   const searchLocation =
//     async (
//       text: string,
//       type: string,
//     ) => {
//       if (type === 'pickup') {
//         setPickupText(text);
//       } else {
//         setDestinationText(text);
//       }

//       setActiveInput(type);

//       if (
//         searchTimeout.current
//       ) {
//         clearTimeout(
//           searchTimeout.current,
//         );
//       }

//       if (
//         text.trim().length < 3
//       ) {
//         setSearchResults([]);

//         return;
//       }

//       searchTimeout.current =
//         setTimeout(
//           async () => {
//             try {
//               setIsSearching(true);

//               const response =
//                 await axios.get(
//                   'https://nominatim.openstreetmap.org/search',
//                   {
//                     params: {
//                       q: text,
//                       format:
//                         'json',
//                       addressdetails: 1,
//                       limit: 10,
//                     },

//                     headers: {
//                       'User-Agent':
//                         'ReactNativeApp',
//                     },
//                   },
//                 );

//               setSearchResults(
//                 response.data,
//               );
//             } catch (error) {
//               console.log(
//                 error,
//               );
//             } finally {
//               setIsSearching(
//                 false,
//               );
//             }
//           },
//           700,
//         );
//     };

//   // BIKE ANIMATION
//   const animateBike = (
//     coordinates: any[],
//   ) => {
//     if (
//       bikeAnimationRef.current
//     ) {
//       clearInterval(
//         bikeAnimationRef.current,
//       );
//     }

//     let index = 0;

//     bikeAnimationRef.current =
//       setInterval(() => {
//         if (
//           index <
//           coordinates.length
//         ) {
//           const point =
//             coordinates[index];

//           setRiderLocation({
//             latitude: point[1],
//             longitude: point[0],
//           });

//           index++;
//         } else {
//           clearInterval(
//             bikeAnimationRef.current,
//           );
//         }
//       }, 700);
//   };

//   // GET ROUTE
//   const getRoute =
//     async (
//       startLng: number,
//       startLat: number,
//       endLng: number,
//       endLat: number,
//     ) => {
//       try {
//         const response =
//           await axios.get(
//             `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`,
//           );

//         const route =
//           response.data
//             .routes[0];

//         const coordinates =
//           route.geometry
//             .coordinates;

//         setRouteCoordinates(
//           coordinates,
//         );

//         setDistance(
//           route.distance /
//             1000,
//         );

//         setDuration(
//           route.duration / 60,
//         );

//         // BIKE MOVE
//         animateBike(
//           coordinates,
//         );
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   // SELECT LOCATION
//   const selectLocation = (
//     item: any,
//   ) => {
//     const lat = parseFloat(
//       item.lat,
//     );

//     const lng = parseFloat(
//       item.lon,
//     );

//     // PICKUP
//     if (
//       activeInput ===
//       'pickup'
//     ) {
//       setPickupLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setPickupText(
//         item.display_name,
//       );

//       // UPDATE ROUTE
//       if (
//         destinationLocation
//       ) {
//         getRoute(
//           lng,
//           lat,
//           destinationLocation.longitude,
//           destinationLocation.latitude,
//         );
//       }
//     }

//     // DESTINATION
//     else {
//       setDestinationLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setDestinationText(
//         item.display_name,
//       );

//       if (
//         pickupLocation
//       ) {
//         getRoute(
//           pickupLocation.longitude,
//           pickupLocation.latitude,
//           lng,
//           lat,
//         );
//       }
//     }

//     // CAMERA MOVE ONLY SEARCH
//     cameraRef.current?.setCamera(
//       {
//         centerCoordinate: [
//           lng,
//           lat,
//         ],

//         zoomLevel: 13,

//         animationDuration: 1000,
//       },
//     );

//     setSearchResults([]);
//   };

//   return (
//     <View
//       style={styles.container}>
//       <StatusBar
//         translucent
//         backgroundColor="transparent"
//         barStyle="dark-content"
//       />

//       {/* SEARCH */}
//       <View
//         style={
//           styles.searchContainer
//         }>
//         {/* PICKUP */}
//         <View
//           style={
//             styles.searchInputContainer
//           }>
//           <Text
//             style={styles.icon}>
//             📍
//           </Text>

//           <TextInput
//             placeholder="Pickup location"
//             placeholderTextColor="#666"
//             value={pickupText}
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'pickup',
//               )
//             }
//             style={
//               styles.searchInput
//             }
//           />
//         </View>

//         {/* DESTINATION */}
//         <View
//           style={[
//             styles.searchInputContainer,
//             {
//               marginTop: 10,
//             },
//           ]}>
//           <Text
//             style={styles.icon}>
//             🏁
//           </Text>

//           <TextInput
//             placeholder="Destination location"
//             placeholderTextColor="#666"
//             value={
//               destinationText
//             }
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'destination',
//               )
//             }
//             style={
//               styles.searchInput
//             }
//           />

//           {isSearching && (
//             <ActivityIndicator
//               size="small"
//               color="#007AFF"
//             />
//           )}
//         </View>

//         {/* SEARCH RESULTS */}
//         {searchResults.length >
//           0 && (
//           <FlatList
//             data={
//               searchResults
//             }
//             keyExtractor={(
//               item,
//               index,
//             ) =>
//               index.toString()
//             }
//             style={
//               styles.resultList
//             }
//             keyboardShouldPersistTaps="handled"
//             renderItem={({
//               item,
//             }) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectLocation(
//                     item,
//                   )
//                 }>
//                 <Text
//                   style={
//                     styles.resultText
//                   }>
//                   {
//                     item.display_name
//                   }
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         )}
//       </View>

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         preferredFramesPerSecond={
//           30
//         }
//         logoEnabled={false}
//         compassEnabled={true}
//         mapStyle={
//           isSatellite
//             ? {
//                 version: 8,

//                 sources: {
//                   satellite:
//                     {
//                       type:
//                         'raster',

//                       tiles:
//                         [
//                           'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
//                         ],

//                       tileSize: 256,
//                     },
//                 },

//                 layers: [
//                   {
//                     id: 'satellite',

//                     type:
//                       'raster',

//                     source:
//                       'satellite',
//                   },
//                 ],
//               }
//             : 'https://tiles.openfreemap.org/styles/liberty'
//         }>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={14}
//         />

//         {/* ROUTE */}
//         {routeCoordinates.length >
//           0 && (
//           <MapLibreGL.ShapeSource
//             id="routeSource"
//             shape={{
//               type:
//                 'Feature',

//               properties:
//                 {},

//               geometry: {
//                 type:
//                   'LineString',

//                 coordinates:
//                   routeCoordinates,
//               },
//             }}>
//             <MapLibreGL.LineLayer
//               id="routeLayer"
//               style={{
//                 lineColor:
//                   '#007AFF',

//                 lineWidth: 6,

//                 lineOpacity: 0.9,

//                 lineCap:
//                   'round',

//                 lineJoin:
//                   'round',
//               }}
//             />
//           </MapLibreGL.ShapeSource>
//         )}

//         {/* LIVE LOCATION */}
//         {currentLocation && (
//           <MapLibreGL.PointAnnotation
//             id="liveLocation"
//             coordinate={[
//               currentLocation.longitude,
//               currentLocation.latitude,
//             ]}>
//             <View
//               style={
//                 styles.liveDot
//               }
//             />
//           </MapLibreGL.PointAnnotation>
//         )}

//         {/* PICKUP */}
//         {pickupLocation && (
//           <MapLibreGL.PointAnnotation
//             id="pickupMarker"
//             draggable
//             coordinate={[
//               pickupLocation.longitude,
//               pickupLocation.latitude,
//             ]}
//             onDragEnd={e => {
//               const coords =
//                 e.geometry
//                   .coordinates;

//               const lng =
//                 coords[0];

//               const lat =
//                 coords[1];

//               setPickupLocation({
//                 latitude: lat,
//                 longitude: lng,
//               });

//               if (
//                 destinationLocation
//               ) {
//                 getRoute(
//                   lng,
//                   lat,
//                   destinationLocation.longitude,
//                   destinationLocation.latitude,
//                 );
//               }
//             }}>
//             <View>
//               <Text
//                 style={{
//                   fontSize: 40,
//                 }}>
//                 📍
//               </Text>
//             </View>
//           </MapLibreGL.PointAnnotation>
//         )}

//         {/* DESTINATION */}
//         {destinationLocation && (
//           <MapLibreGL.PointAnnotation
//             id="destinationMarker"
//             draggable
//             coordinate={[
//               destinationLocation.longitude,
//               destinationLocation.latitude,
//             ]}
//             onDragEnd={e => {
//               const coords =
//                 e.geometry
//                   .coordinates;

//               const lng =
//                 coords[0];

//               const lat =
//                 coords[1];

//               setDestinationLocation(
//                 {
//                   latitude:
//                     lat,

//                   longitude:
//                     lng,
//                 },
//               );

//               if (
//                 pickupLocation
//               ) {
//                 getRoute(
//                   pickupLocation.longitude,
//                   pickupLocation.latitude,
//                   lng,
//                   lat,
//                 );
//               }
//             }}>
//             <View>
//               <Text
//                 style={{
//                   fontSize: 40,
//                 }}>
//                 🏁
//               </Text>
//             </View>
//           </MapLibreGL.PointAnnotation>
//         )}

//         {/* BIKE */}
//         {riderLocation && (
//           <MapLibreGL.MarkerView
//             id="bikeMarker"
//             coordinate={[
//               riderLocation.longitude,
//               riderLocation.latitude,
//             ]}>
//             <View>
//               <Image
//                 source={require('../assets/images/bike.gif')}
//                 style={{
//                   width: 60,
//                   height: 60,
//                   resizeMode:
//                     'contain',
//                 }}
//               />
//             </View>
//           </MapLibreGL.MarkerView>
//         )}
//       </MapLibreGL.MapView>

//       {/* SATELLITE */}
//       <TouchableOpacity
//         style={
//           styles.satelliteButton
//         }
//         onPress={() =>
//           setIsSatellite(
//             !isSatellite,
//           )
//         }>
//         <Text
//           style={
//             styles.buttonText
//           }>
//           {isSatellite
//             ? '🗺️'
//             : '🛰️'}
//         </Text>
//       </TouchableOpacity>

//       {/* GPS */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={() => {
//           if (
//             currentLocation
//           ) {
//             cameraRef.current?.setCamera(
//               {
//                 centerCoordinate:
//                   [
//                     currentLocation.longitude,

//                     currentLocation.latitude,
//                   ],

//                 zoomLevel: 16,

//                 animationDuration: 1200,
//               },
//             );
//           }
//         }}>
//         <Text
//           style={
//             styles.buttonText
//           }>
//           ◎
//         </Text>
//       </TouchableOpacity>

//       {/* DETAILS */}
//       <View
//         style={
//           styles.bottomCard
//         }>
//         <Text
//           style={styles.title}>
//           Route Details
//         </Text>

//         <Text
//           style={styles.text}>
//           Distance:
//           {' '}
//           {distance.toFixed(
//             2,
//           )}{' '}
//           km
//         </Text>

//         <Text
//           style={styles.text}>
//           Duration:
//           {' '}
//           {duration.toFixed(
//             0,
//           )}{' '}
//           min
//         </Text>
//       </View>
//     </View>
//   );
// }

// const styles =
//   StyleSheet.create({
//     container: {
//       flex: 1,
//     },

//     map: {
//       flex: 1,
//     },

//     searchContainer: {
//       position:
//         'absolute',

//       top: 55,

//       left: 15,

//       right: 15,

//       zIndex: 999,
//     },

//     searchInputContainer:
//       {
//         flexDirection:
//           'row',

//         alignItems:
//           'center',

//         backgroundColor:
//           '#fff',

//         borderRadius: 30,

//         height: 55,

//         paddingHorizontal: 15,

//         elevation: 8,
//       },

//     icon: {
//       fontSize: 22,

//       marginRight: 10,
//     },

//     searchInput: {
//       flex: 1,

//       fontSize: 16,

//       color: '#000',
//     },

//     resultList: {
//       backgroundColor:
//         '#fff',

//       marginTop: 8,

//       borderRadius: 20,

//       maxHeight: 250,

//       elevation: 8,
//     },

//     resultItem: {
//       padding: 15,

//       borderBottomWidth: 1,

//       borderBottomColor:
//         '#eee',
//     },

//     resultText: {
//       color: '#000',

//       fontSize: 14,
//     },

//     liveDot: {
//       width: 18,

//       height: 18,

//       borderRadius: 9,

//       backgroundColor:
//         '#007AFF',

//       borderWidth: 3,

//       borderColor:
//         '#fff',
//     },

//     satelliteButton: {
//       position:
//         'absolute',

//       right: 20,

//       bottom: 300,

//       width: 60,

//       height: 60,

//       borderRadius: 30,

//       backgroundColor:
//         '#fff',

//       justifyContent:
//         'center',

//       alignItems:
//         'center',

//       elevation: 8,
//     },

//     gpsButton: {
//       position:
//         'absolute',

//       right: 20,

//       bottom: 220,

//       width: 60,

//       height: 60,

//       borderRadius: 30,

//       backgroundColor:
//         '#fff',

//       justifyContent:
//         'center',

//       alignItems:
//         'center',

//       elevation: 8,
//     },

//     buttonText: {
//       fontSize: 28,
//     },

//     bottomCard: {
//       position:
//         'absolute',

//       bottom: 20,

//       left: 15,

//       right: 15,

//       backgroundColor:
//         '#fff',

//       borderRadius: 25,

//       padding: 20,

//       elevation: 10,
//     },

//     title: {
//       fontSize: 20,

//       fontWeight: '700',

//       color: '#000',

//       marginBottom: 10,
//     },

//     text: {
//       fontSize: 16,

//       color: '#333',

//       marginBottom: 6,
//     },
//   });

// working in progress11 polyline route and live tracking with openstreetmap and maplibre in react native

// // MapScreen.tsx

// import React, {
//   useEffect,
//   useRef,
//   useState,
// } from 'react';

// import {
//   View,
//   StyleSheet,
//   Text,
//   PermissionsAndroid,
//   Platform,
//   TouchableOpacity,
//   TextInput,
//   FlatList,
//   ActivityIndicator,
//   StatusBar,
//   Image,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// type LocationType = {
//   latitude: number;
//   longitude: number;
// };

// export default function MapScreen() {
//   const cameraRef = useRef<any>(null);

//   const searchTimeout = useRef<any>(null);

//   // MAP MODE
//   const [isSatellite, setIsSatellite] =
//     useState(false);

//   // SEARCH
//   const [pickupText, setPickupText] =
//     useState('');

//   const [
//     destinationText,
//     setDestinationText,
//   ] = useState('');

//   const [activeInput, setActiveInput] =
//     useState('pickup');

//   const [searchResults, setSearchResults] =
//     useState<any[]>([]);

//   const [isSearching, setIsSearching] =
//     useState(false);

//   // LIVE LOCATION
//   const [currentLocation, setCurrentLocation] =
//     useState<LocationType | null>(
//       null,
//     );

//   // PICKUP
//   const [pickupLocation, setPickupLocation] =
//     useState<LocationType | null>(
//       null,
//     );

//   // DESTINATION
//   const [
//     destinationLocation,
//     setDestinationLocation,
//   ] = useState<LocationType | null>(
//     null,
//   );

//   // RIDER
//   const [riderLocation, setRiderLocation] =
//     useState<LocationType | null>(
//       null,
//     );

//   // ROUTE
//   const [routeCoordinates, setRouteCoordinates] =
//     useState<any[]>([]);

//   const [distance, setDistance] =
//     useState(0);

//   const [duration, setDuration] =
//     useState(0);

//   // LOCATION PERMISSION
//   useEffect(() => {
//     requestPermission();
//   }, []);

//   // LIVE TRACKING
//   useEffect(() => {
//     let watchId: any;

//     watchId =
//       Geolocation.watchPosition(
//         position => {
//           const lat =
//             position.coords.latitude;

//           const lng =
//             position.coords.longitude;

//           const current = {
//             latitude: lat,
//             longitude: lng,
//           };

//           setCurrentLocation(current);

//           // FIRST TIME ONLY
//           setPickupLocation(prev => {
//             if (!prev) {
//               return current;
//             }

//             return prev;
//           });

//           setPickupText(prev => {
//             if (!prev) {
//               return 'Current Location';
//             }

//             return prev;
//           });
//         },

//         error => {
//           console.log(error);
//         },

//         {
//           enableHighAccuracy: true,
//           distanceFilter: 5,
//           interval: 3000,
//           fastestInterval: 2000,
//         },
//       );

//     return () => {
//       if (watchId) {
//         Geolocation.clearWatch(watchId);
//       }
//     };
//   }, []);

//   // REQUEST LOCATION
//   const requestPermission =
//     async () => {
//       try {
//         if (
//           Platform.OS === 'android'
//         ) {
//           const granted =
//             await PermissionsAndroid.request(
//               PermissionsAndroid
//                 .PERMISSIONS
//                 .ACCESS_FINE_LOCATION,
//             );

//           if (
//             granted ===
//             PermissionsAndroid
//               .RESULTS.GRANTED
//           ) {
//             getCurrentLocation();
//           }
//         } else {
//           getCurrentLocation();
//         }
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   // GET CURRENT LOCATION
//   const getCurrentLocation =
//     () => {
//       Geolocation.getCurrentPosition(
//         position => {
//           const lat =
//             position.coords.latitude;

//           const lng =
//             position.coords.longitude;

//           const current = {
//             latitude: lat,
//             longitude: lng,
//           };

//           setCurrentLocation(current);

//           setPickupLocation(current);

//           cameraRef.current?.setCamera({
//             centerCoordinate: [
//               lng,
//               lat,
//             ],

//             zoomLevel: 15,

//             animationDuration: 1500,
//           });
//         },

//         error => {
//           console.log(error);
//         },

//         {
//           enableHighAccuracy: true,
//           timeout: 15000,
//           maximumAge: 10000,
//         },
//       );
//     };

//   // SEARCH LOCATION
//   const searchLocation =
//     async (
//       text: string,
//       type: string,
//     ) => {
//       if (type === 'pickup') {
//         setPickupText(text);
//       } else {
//         setDestinationText(text);
//       }

//       setActiveInput(type);

//       if (
//         searchTimeout.current
//       ) {
//         clearTimeout(
//           searchTimeout.current,
//         );
//       }

//       if (
//         text.trim().length < 3
//       ) {
//         setSearchResults([]);

//         return;
//       }

//       searchTimeout.current =
//         setTimeout(
//           async () => {
//             try {
//               setIsSearching(true);

//               const response =
//                 await axios.get(
//                   'https://nominatim.openstreetmap.org/search',
//                   {
//                     params: {
//                       q: text,
//                       format:
//                         'json',
//                       addressdetails: 1,
//                       limit: 10,
//                     },

//                     headers: {
//                       'User-Agent':
//                         'ReactNativeApp',
//                     },
//                   },
//                 );

//               setSearchResults(
//                 response.data,
//               );
//             } catch (error) {
//               console.log(
//                 error,
//               );
//             } finally {
//               setIsSearching(
//                 false,
//               );
//             }
//           },
//           700,
//         );
//     };

//   // BIKE ANIMATION
//   const animateBike = (
//     coordinates: any[],
//   ) => {
//     if (
//       !coordinates ||
//       coordinates.length === 0
//     ) {
//       return;
//     }

//     let index = 0;

//     const interval = setInterval(() => {
//       if (
//         index <
//         coordinates.length
//       ) {
//         const point =
//           coordinates[index];

//         setRiderLocation({
//           latitude: point[1],
//           longitude: point[0],
//         });

//         index++;
//       } else {
//         clearInterval(interval);
//       }
//     }, 500);
//   };

//   // GET ROUTE
//   const getRoute =
//     async (
//       startLng: number,
//       startLat: number,
//       endLng: number,
//       endLat: number,
//     ) => {
//       try {
//         const response =
//           await axios.get(
//             `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`,
//           );

//         const route =
//           response.data
//             .routes[0];

//         const coordinates =
//           route.geometry
//             .coordinates;

//         setRouteCoordinates(
//           coordinates,
//         );

//         setDistance(
//           route.distance /
//             1000,
//         );

//         setDuration(
//           route.duration / 60,
//         );

//         // START BIKE
//         animateBike(
//           coordinates,
//         );
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   // SELECT LOCATION
//   const selectLocation = (
//     item: any,
//   ) => {
//     const lat = parseFloat(
//       item.lat,
//     );

//     const lng = parseFloat(
//       item.lon,
//     );

//     if (
//       activeInput ===
//       'pickup'
//     ) {
//       setPickupLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setPickupText(
//         item.display_name,
//       );
//     } else {
//       setDestinationLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setDestinationText(
//         item.display_name,
//       );
//     }

//     // ROUTE
//     if (
//       activeInput ===
//         'destination' &&
//       pickupLocation
//     ) {
//       getRoute(
//         pickupLocation.longitude,
//         pickupLocation.latitude,
//         lng,
//         lat,
//       );
//     }

//     // CAMERA
//     cameraRef.current?.setCamera({
//       centerCoordinate: [
//         lng,
//         lat,
//       ],

//       zoomLevel: 13,

//       animationDuration: 1000,
//     });

//     setSearchResults([]);
//   };

//   return (
//     <View
//       style={styles.container}>
//       <StatusBar
//         translucent
//         backgroundColor="transparent"
//         barStyle="dark-content"
//       />

//       {/* SEARCH */}
//       <View
//         style={
//           styles.searchContainer
//         }>
//         {/* PICKUP */}
//         <View
//           style={
//             styles.searchInputContainer
//           }>
//           <Text
//             style={styles.icon}>
//             📍
//           </Text>

//           <TextInput
//             placeholder="Pickup location"
//             placeholderTextColor="#666"
//             value={pickupText}
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'pickup',
//               )
//             }
//             style={
//               styles.searchInput
//             }
//           />
//         </View>

//         {/* DESTINATION */}
//         <View
//           style={[
//             styles.searchInputContainer,
//             {
//               marginTop: 10,
//             },
//           ]}>
//           <Text
//             style={styles.icon}>
//             🏁
//           </Text>

//           <TextInput
//             placeholder="Destination"
//             placeholderTextColor="#666"
//             value={
//               destinationText
//             }
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'destination',
//               )
//             }
//             style={
//               styles.searchInput
//             }
//           />

//           {isSearching && (
//             <ActivityIndicator
//               size="small"
//               color="#007AFF"
//             />
//           )}
//         </View>

//         {/* SEARCH RESULTS */}
//         {searchResults.length >
//           0 && (
//           <FlatList
//             data={
//               searchResults
//             }
//             keyExtractor={(
//               item,
//               index,
//             ) =>
//               index.toString()
//             }
//             style={
//               styles.resultList
//             }
//             keyboardShouldPersistTaps="handled"
//             renderItem={({
//               item,
//             }) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectLocation(
//                     item,
//                   )
//                 }>
//                 <Text
//                   style={
//                     styles.resultText
//                   }>
//                   {
//                     item.display_name
//                   }
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         )}
//       </View>

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         logoEnabled={false}
//         compassEnabled={true}
//         mapStyle={
//           isSatellite
//             ? {
//                 version: 8,

//                 sources: {
//                   satellite:
//                     {
//                       type:
//                         'raster',

//                       tiles:
//                         [
//                           'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
//                         ],

//                       tileSize: 256,
//                     },
//                 },

//                 layers: [
//                   {
//                     id: 'satellite',

//                     type:
//                       'raster',

//                     source:
//                       'satellite',
//                   },
//                 ],
//               }
//             : 'https://tiles.openfreemap.org/styles/liberty'
//         }>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={14}
//           centerCoordinate={
//             currentLocation
//               ? [
//                   currentLocation.longitude,
//                   currentLocation.latitude,
//                 ]
//               : [
//                   88.3639,
//                   22.5726,
//                 ]
//           }
//         />

//         {/* ROUTE */}
//         {routeCoordinates.length >
//           0 && (
//           <MapLibreGL.ShapeSource
//             id="routeSource"
//             shape={{
//               type:
//                 'Feature',

//               properties:
//                 {},

//               geometry: {
//                 type:
//                   'LineString',

//                 coordinates:
//                   routeCoordinates,
//               },
//             }}>
//             <MapLibreGL.LineLayer
//               id="routeLayer"
//               style={{
//                 lineColor:
//                   '#007AFF',

//                 lineWidth: 6,

//                 lineOpacity: 0.9,

//                 lineCap:
//                   'round',

//                 lineJoin:
//                   'round',
//               }}
//             />
//           </MapLibreGL.ShapeSource>
//         )}

//         {/* LIVE LOCATION */}
//         {currentLocation && (
//           <MapLibreGL.PointAnnotation
//             id="liveLocation"
//             coordinate={[
//               currentLocation.longitude,
//               currentLocation.latitude,
//             ]}>
//             <View
//               style={
//                 styles.liveDot
//               }
//             />
//           </MapLibreGL.PointAnnotation>
//         )}

//         {/* PICKUP MARKER */}
//         {pickupLocation && (
//           <MapLibreGL.PointAnnotation
//             id="pickupMarker"
//             draggable
//             coordinate={[
//               pickupLocation.longitude,
//               pickupLocation.latitude,
//             ]}
//             onDragEnd={e => {
//               const coords =
//                 e.geometry
//                   .coordinates;

//               const lng =
//                 coords[0];

//               const lat =
//                 coords[1];

//               setPickupLocation({
//                 latitude: lat,
//                 longitude: lng,
//               });

//               if (
//                 destinationLocation
//               ) {
//                 getRoute(
//                   lng,
//                   lat,
//                   destinationLocation.longitude,
//                   destinationLocation.latitude,
//                 );
//               }
//             }}>
//             <Text
//               style={
//                 styles.markerEmoji
//               }>
//               📍
//             </Text>
//           </MapLibreGL.PointAnnotation>
//         )}

//         {/* DESTINATION */}
//         {destinationLocation && (
//           <MapLibreGL.PointAnnotation
//             id="destinationMarker"
//             draggable
//             coordinate={[
//               destinationLocation.longitude,
//               destinationLocation.latitude,
//             ]}
//             onDragEnd={e => {
//               const coords =
//                 e.geometry
//                   .coordinates;

//               const lng =
//                 coords[0];

//               const lat =
//                 coords[1];

//               setDestinationLocation(
//                 {
//                   latitude:
//                     lat,

//                   longitude:
//                     lng,
//                 },
//               );

//               if (
//                 pickupLocation
//               ) {
//                 getRoute(
//                   pickupLocation.longitude,
//                   pickupLocation.latitude,
//                   lng,
//                   lat,
//                 );
//               }
//             }}>
//             <Text
//               style={
//                 styles.destinationEmoji
//               }>
//               🏁
//             </Text>
//           </MapLibreGL.PointAnnotation>
//         )}

//         {/* BIKE RIDER */}
//         {riderLocation && (
//           <MapLibreGL.PointAnnotation
//             id="bikeMarker"
//             coordinate={[
//               riderLocation.longitude,
//               riderLocation.latitude,
//             ]}>
//             <Image
//               source={require('../assets/images/bike.png')}
//               style={{
//                 width: 55,
//                 height: 55,
//                 resizeMode:
//                   'contain',
//               }}
//             />
//           </MapLibreGL.PointAnnotation>
//         )}
//       </MapLibreGL.MapView>

//       {/* SATELLITE */}
//       <TouchableOpacity
//         style={
//           styles.satelliteButton
//         }
//         onPress={() =>
//           setIsSatellite(
//             !isSatellite,
//           )
//         }>
//         <Text
//           style={
//             styles.buttonText
//           }>
//           {isSatellite
//             ? '🗺️'
//             : '🛰️'}
//         </Text>
//       </TouchableOpacity>

//       {/* GPS */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={() => {
//           if (
//             currentLocation
//           ) {
//             cameraRef.current?.setCamera(
//               {
//                 centerCoordinate:
//                   [
//                     currentLocation.longitude,

//                     currentLocation.latitude,
//                   ],

//                 zoomLevel: 16,

//                 animationDuration: 1000,
//               },
//             );
//           }
//         }}>
//         <Text
//           style={
//             styles.buttonText
//           }>
//           ◎
//         </Text>
//       </TouchableOpacity>

//       {/* CARD */}
//       <View
//         style={
//           styles.bottomCard
//         }>
//         <Text
//           style={styles.title}>
//           Route Details
//         </Text>

//         <Text
//           style={styles.text}>
//           Distance:
//           {' '}
//           {distance.toFixed(
//             2,
//           )}{' '}
//           km
//         </Text>

//         <Text
//           style={styles.text}>
//           Duration:
//           {' '}
//           {duration.toFixed(
//             0,
//           )}{' '}
//           min
//         </Text>
//       </View>
//     </View>
//   );
// }

// const styles =
//   StyleSheet.create({
//     container: {
//       flex: 1,
//     },

//     map: {
//       flex: 1,
//     },

//     searchContainer: {
//       position:
//         'absolute',

//       top: 55,

//       left: 15,

//       right: 15,

//       zIndex: 999,
//     },

//     searchInputContainer:
//       {
//         flexDirection:
//           'row',

//         alignItems:
//           'center',

//         backgroundColor:
//           '#fff',

//         borderRadius: 30,

//         height: 55,

//         paddingHorizontal: 15,

//         elevation: 8,
//       },

//     icon: {
//       fontSize: 22,

//       marginRight: 10,
//     },

//     searchInput: {
//       flex: 1,

//       fontSize: 16,

//       color: '#000',
//     },

//     resultList: {
//       backgroundColor:
//         '#fff',

//       marginTop: 8,

//       borderRadius: 20,

//       maxHeight: 250,

//       elevation: 8,
//     },

//     resultItem: {
//       padding: 15,

//       borderBottomWidth: 1,

//       borderBottomColor:
//         '#eee',
//     },

//     resultText: {
//       color: '#000',

//       fontSize: 14,
//     },

//     markerEmoji: {
//       fontSize: 40,
//     },

//     destinationEmoji: {
//       fontSize: 40,
//     },

//     liveDot: {
//       width: 18,

//       height: 18,

//       borderRadius: 9,

//       backgroundColor:
//         '#007AFF',

//       borderWidth: 3,

//       borderColor:
//         '#fff',
//     },

//     satelliteButton: {
//       position:
//         'absolute',

//       right: 20,

//       bottom: 300,

//       width: 60,

//       height: 60,

//       borderRadius: 30,

//       backgroundColor:
//         '#fff',

//       justifyContent:
//         'center',

//       alignItems:
//         'center',

//       elevation: 8,
//     },

//     gpsButton: {
//       position:
//         'absolute',

//       right: 20,

//       bottom: 220,

//       width: 60,

//       height: 60,

//       borderRadius: 30,

//       backgroundColor:
//         '#fff',

//       justifyContent:
//         'center',

//       alignItems:
//         'center',

//       elevation: 8,
//     },

//     buttonText: {
//       fontSize: 28,
//     },

//     bottomCard: {
//       position:
//         'absolute',

//       bottom: 20,

//       left: 15,

//       right: 15,

//       backgroundColor:
//         '#fff',

//       borderRadius: 25,

//       padding: 20,

//       elevation: 10,
//     },

//     title: {
//       fontSize: 20,

//       fontWeight: '700',

//       color: '#000',

//       marginBottom: 10,
//     },

//     text: {
//       fontSize: 16,

//       color: '#333',

//       marginBottom: 6,
//     },
//   });

// working in progress11 polyline route and live tracking with openstreetmap and maplibre in react native

// import React, {useEffect, useRef, useState} from 'react';

// import {
//   View,
//   StyleSheet,
//   Text,
//   PermissionsAndroid,
//   Platform,
//   TouchableOpacity,
//   TextInput,
//   FlatList,
//   ActivityIndicator,
//   StatusBar,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// type LocationType = {
//   latitude: number;
//   longitude: number;
// };

// export default function MapScreen() {
//   const cameraRef = useRef<any>(null);

//   const searchTimeout = useRef<any>(null);

//   // SATELLITE MODE
//   const [isSatellite, setIsSatellite] =
//     useState(false);

//   // SEARCH
//   const [sourceText, setSourceText] =
//     useState('');

//   const [
//     destinationText,
//     setDestinationText,
//   ] = useState('');

//   const [activeInput, setActiveInput] =
//     useState('destination');

//   const [searchResults, setSearchResults] =
//     useState<any[]>([]);

//   const [isSearching, setIsSearching] =
//     useState(false);

//   // CURRENT LOCATION
//   const [currentLocation, setCurrentLocation] =
//     useState<LocationType | null>(
//       null,
//     );

//   // CURRENT ADDRESS
//   const [currentAddress, setCurrentAddress] =
//     useState('');

//   // SOURCE LOCATION
//   const [sourceLocation, setSourceLocation] =
//     useState<LocationType | null>(
//       null,
//     );

//   // DESTINATION LOCATION
//   const [
//     destinationLocation,
//     setDestinationLocation,
//   ] = useState<LocationType | null>(
//     null,
//   );

//   // ROUTE
//   const [routeCoordinates, setRouteCoordinates] =
//     useState<any[]>([]);

//   const [distance, setDistance] =
//     useState(0);

//   const [duration, setDuration] =
//     useState(0);

//   // LOCATION PERMISSION
//   useEffect(() => {
//     requestPermission();
//   }, []);

//   // LIVE TRACKING
//   useEffect(() => {
//     let watchId: any;

//     watchId =
//       Geolocation.watchPosition(
//         position => {
//           const lat =
//             position.coords.latitude;

//           const lng =
//             position.coords.longitude;

//           const current = {
//             latitude: lat,
//             longitude: lng,
//           };

//           setCurrentLocation(
//             current,
//           );

//           // ONLY FIRST TIME
//           setSourceLocation(
//             (
//               prev:
//                 | LocationType
//                 | null,
//             ) =>
//               prev ||
//               current,
//           );

//           getAddress(
//             lat,
//             lng,
//             true,
//           );
//         },

//         error => {
//           console.log(error);
//         },

//         {
//           enableHighAccuracy: true,
//           distanceFilter: 5,
//           interval: 3000,
//           fastestInterval: 2000,
//         },
//       );

//     return () => {
//       if (watchId) {
//         Geolocation.clearWatch(
//           watchId,
//         );
//       }
//     };
//   }, []);

//   // REQUEST LOCATION
//   const requestPermission =
//     async () => {
//       try {
//         if (
//           Platform.OS === 'android'
//         ) {
//           const granted =
//             await PermissionsAndroid.request(
//               PermissionsAndroid
//                 .PERMISSIONS
//                 .ACCESS_FINE_LOCATION,
//             );

//           if (
//             granted ===
//             PermissionsAndroid
//               .RESULTS.GRANTED
//           ) {
//             getCurrentLocation();
//           }
//         } else {
//           getCurrentLocation();
//         }
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   // GET CURRENT LOCATION
//   const getCurrentLocation =
//     () => {
//       Geolocation.getCurrentPosition(
//         position => {
//           const lat =
//             position.coords.latitude;

//           const lng =
//             position.coords.longitude;

//           const current = {
//             latitude: lat,
//             longitude: lng,
//           };

//           setCurrentLocation(
//             current,
//           );

//           setSourceLocation(
//             current,
//           );

//           setSourceText(
//             'Current Location',
//           );

//           getAddress(
//             lat,
//             lng,
//             true,
//           );

//           // MOVE CAMERA
//           cameraRef.current?.setCamera(
//             {
//               centerCoordinate: [
//                 lng,
//                 lat,
//               ],

//               zoomLevel: 15,

//               animationDuration: 1500,
//             },
//           );
//         },

//         error => {
//           console.log(error);
//         },

//         {
//           enableHighAccuracy: true,
//           timeout: 15000,
//           maximumAge: 10000,
//         },
//       );
//     };

//   // GET ADDRESS
//   const getAddress =
//     async (
//       lat: number,
//       lng: number,
//       isCurrent = false,
//     ) => {
//       try {
//         const response =
//           await axios.get(
//             'https://nominatim.openstreetmap.org/reverse',
//             {
//               params: {
//                 format: 'json',
//                 lat,
//                 lon: lng,
//               },

//               headers: {
//                 'User-Agent':
//                   'ReactNativeApp',
//               },
//             },
//           );

//         const address =
//           response.data
//             .display_name;

//         if (isCurrent) {
//           setCurrentAddress(
//             address,
//           );
//         }
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   // SEARCH LOCATION
//   const searchLocation =
//     async (
//       text: string,
//       type: string,
//     ) => {
//       if (type === 'source') {
//         setSourceText(text);
//       } else {
//         setDestinationText(
//           text,
//         );
//       }

//       setActiveInput(type);

//       if (
//         searchTimeout.current
//       ) {
//         clearTimeout(
//           searchTimeout.current,
//         );
//       }

//       if (
//         text.trim().length < 3
//       ) {
//         setSearchResults([]);

//         return;
//       }

//       searchTimeout.current =
//         setTimeout(
//           async () => {
//             try {
//               setIsSearching(
//                 true,
//               );

//               const response =
//                 await axios.get(
//                   'https://nominatim.openstreetmap.org/search',
//                   {
//                     params: {
//                       q: text,
//                       format:
//                         'json',
//                       addressdetails: 1,
//                       limit: 10,
//                     },

//                     headers: {
//                       'User-Agent':
//                         'ReactNativeApp',
//                     },
//                   },
//                 );

//               setSearchResults(
//                 response.data,
//               );
//             } catch (error) {
//               console.log(
//                 error,
//               );
//             } finally {
//               setIsSearching(
//                 false,
//               );
//             }
//           },
//           700,
//         );
//     };

//   // GET ROUTE
//   const getRoute =
//     async (
//       startLng: number,
//       startLat: number,
//       endLng: number,
//       endLat: number,
//     ) => {
//       try {
//         const response =
//           await axios.get(
//             `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`,
//           );

//         const route =
//           response.data
//             .routes[0];

//         setRouteCoordinates(
//           route.geometry
//             .coordinates,
//         );

//         setDistance(
//           route.distance /
//             1000,
//         );

//         setDuration(
//           route.duration / 60,
//         );
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   // SELECT LOCATION
//   const selectLocation = (
//     item: any,
//   ) => {
//     const lat = parseFloat(
//       item.lat,
//     );

//     const lng = parseFloat(
//       item.lon,
//     );

//     if (
//       activeInput ===
//       'source'
//     ) {
//       setSourceLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setSourceText(
//         item.display_name,
//       );

//       if (
//         destinationLocation
//       ) {
//         getRoute(
//           lng,
//           lat,

//           destinationLocation.longitude,

//           destinationLocation.latitude,
//         );
//       }
//     } else {
//       setDestinationLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setDestinationText(
//         item.display_name,
//       );

//       if (
//         sourceLocation
//       ) {
//         getRoute(
//           sourceLocation.longitude,

//           sourceLocation.latitude,

//           lng,

//           lat,
//         );
//       }
//     }

//     // MOVE CAMERA
//     cameraRef.current?.setCamera(
//       {
//         centerCoordinate: [
//           lng,
//           lat,
//         ],

//         zoomLevel: 13,

//         animationDuration: 1200,
//       },
//     );

//     setSearchResults([]);
//   };

//   // CLEAR DESTINATION
//   const clearDestination =
//     () => {
//       setDestinationText(
//         '',
//       );

//       setDestinationLocation(
//         null,
//       );

//       setRouteCoordinates([]);

//       setDistance(0);

//       setDuration(0);
//     };

//   return (
//     <View
//       style={styles.container}>
//       <StatusBar
//         translucent
//         backgroundColor="transparent"
//         barStyle="dark-content"
//       />

//       {/* SEARCH */}
//       <View
//         style={
//           styles.searchContainer
//         }>
//         {/* SOURCE */}
//         <View
//           style={
//             styles.searchInputContainer
//           }>
//           <Text
//             style={styles.icon}>
//             📍
//           </Text>

//           <TextInput
//             placeholder="Source location"
//             placeholderTextColor="#666"
//             value={sourceText}
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'source',
//               )
//             }
//             style={
//               styles.searchInput
//             }
//           />
//         </View>

//         {/* DESTINATION */}
//         <View
//           style={[
//             styles.searchInputContainer,
//             {
//               marginTop: 10,
//             },
//           ]}>
//           <Text
//             style={styles.icon}>
//             📍
//           </Text>

//           <TextInput
//             placeholder="Destination location"
//             placeholderTextColor="#666"
//             value={
//               destinationText
//             }
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'destination',
//               )
//             }
//             style={
//               styles.searchInput
//             }
//           />

//           {isSearching && (
//             <ActivityIndicator
//               size="small"
//               color="#007AFF"
//             />
//           )}

//           {/* CLEAR */}
//           {destinationText.length >
//             0 && (
//             <TouchableOpacity
//               onPress={
//                 clearDestination
//               }>
//               <Text
//                 style={{
//                   fontSize: 18,
//                 }}>
//                 ✖
//               </Text>
//             </TouchableOpacity>
//           )}
//         </View>

//         {/* SEARCH RESULTS */}
//         {searchResults.length >
//           0 && (
//           <FlatList
//             data={
//               searchResults
//             }
//             keyExtractor={(
//               item,
//               index,
//             ) =>
//               index.toString()
//             }
//             style={
//               styles.resultList
//             }
//             keyboardShouldPersistTaps="handled"
//             renderItem={({
//               item,
//             }) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectLocation(
//                     item,
//                   )
//                 }>
//                 <Text
//                   style={
//                     styles.resultText
//                   }>
//                   {
//                     item.display_name
//                   }
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         )}
//       </View>

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle={
//           isSatellite
//             ? {
//                 version: 8,

//                 sources: {
//                   satellite:
//                     {
//                       type:
//                         'raster',

//                       tiles:
//                         [
//                           'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
//                         ],

//                       tileSize: 256,
//                     },
//                 },

//                 layers: [
//                   {
//                     id: 'satellite',

//                     type:
//                       'raster',

//                     source:
//                       'satellite',
//                   },
//                 ],
//               }
//             : 'https://tiles.openfreemap.org/styles/liberty'
//         }
//         logoEnabled={false}
//         compassEnabled={true}>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={13}
//           centerCoordinate={
//             sourceLocation
//               ? [
//                   sourceLocation.longitude,

//                   sourceLocation.latitude,
//                 ]
//               : [
//                   88.3639,
//                   22.5726,
//                 ]
//           }
//         />

//         {/* AREA CIRCLE */}
//         {destinationLocation && (
//           <MapLibreGL.ShapeSource
//             id="circleSource"
//             shape={{
//               type:
//                 'Feature',

//               properties:
//                 {},

//               geometry: {
//                 type:
//                   'Point',

//                 coordinates:
//                   [
//                     destinationLocation.longitude,

//                     destinationLocation.latitude,
//                   ],
//               },
//             }}>
//             <MapLibreGL.CircleLayer
//               id="circleLayer"
//               style={{
//                 circleRadius: 80,

//                 circleColor:
//                   'rgba(0,122,255,0.15)',

//                 circleStrokeWidth: 2,

//                 circleStrokeColor:
//                   'rgba(0,122,255,0.5)',
//               }}
//             />
//           </MapLibreGL.ShapeSource>
//         )}

//         {/* ROUTE */}
//         {sourceLocation &&
//           destinationLocation &&
//           routeCoordinates.length >
//             0 && (
//             <MapLibreGL.ShapeSource
//               id="routeSource"
//               shape={{
//                 type:
//                   'Feature',

//                 properties:
//                   {},

//                 geometry: {
//                   type:
//                     'LineString',

//                   coordinates:
//                     routeCoordinates,
//                 },
//               }}>
//               <MapLibreGL.LineLayer
//                 id="routeLayer"
//                 style={{
//                   lineColor:
//                     '#007AFF',

//                   lineWidth: 6,

//                   lineOpacity: 0.9,

//                   lineCap:
//                     'round',

//                   lineJoin:
//                     'round',
//                 }}
//               />
//             </MapLibreGL.ShapeSource>
//           )}
// {/* SOURCE MARKER */}
// {sourceLocation && (
//   <MapLibreGL.PointAnnotation
//     id="sourceMarker"
//     coordinate={[
//       sourceLocation.longitude,
//       sourceLocation.latitude,
//     ]}>

//     <View style={styles.markerContainer}>

//       <Text style={styles.locationEmoji}>
//         📍
//       </Text>

//     </View>

//   </MapLibreGL.PointAnnotation>
// )}
//         {/* SOURCE MARKER
//         {sourceLocation && (
//           <MapLibreGL.PointAnnotation
//             id="sourceMarker"
//             coordinate={[
//               sourceLocation.longitude,

//               sourceLocation.latitude,
//             ]}>
//             <View
//               style={
//                 styles.markerContainer
//               }>
//               <View
//                 style={
//                   styles.markerDot
//                 }
//               />

//               <View
//                 style={
//                   styles.markerLine
//                 }
//               />
//             </View>
//           </MapLibreGL.PointAnnotation>
//         )} */}

//         {/* DESTINATION MARKER */}
//         {destinationLocation && (
//           <MapLibreGL.PointAnnotation
//             id="destinationMarker"
//             coordinate={[
//               destinationLocation.longitude,

//               destinationLocation.latitude,
//             ]}
//             draggable
//             onDragEnd={e => {
//               const coords =
//                 e.geometry
//                   .coordinates;

//               const lng =
//                 coords[0];

//               const lat =
//                 coords[1];

//               setDestinationLocation(
//                 {
//                   latitude:
//                     lat,

//                   longitude:
//                     lng,
//                 },
//               );

//               if (
//                 sourceLocation
//               ) {
//                 getRoute(
//                   sourceLocation.longitude,

//                   sourceLocation.latitude,

//                   lng,

//                   lat,
//                 );
//               }
//             }}>
//             <View
//               style={
//                 styles.markerContainer
//               }>
//               <View
//                 style={
//                   styles.markerDot
//                 }
//               />

//               <View
//                 style={
//                   styles.markerLine
//                 }
//               />

//               <Text
//                 style={
//                   styles.markerEmoji
//                 }>
//                 📍
//               </Text>
//             </View>
//           </MapLibreGL.PointAnnotation>
//         )}
//       </MapLibreGL.MapView>

//       {/* SATELLITE BUTTON */}
//       <TouchableOpacity
//         style={
//           styles.satelliteButton
//         }
//         onPress={() =>
//           setIsSatellite(
//             !isSatellite,
//           )
//         }>
//         <Text
//           style={
//             styles.satelliteText
//           }>
//           {isSatellite
//             ? '🗺️'
//             : '🛰️'}
//         </Text>
//       </TouchableOpacity>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={() => {
//           if (
//             currentLocation
//           ) {
//             // UPDATE SOURCE MARKER
//             setSourceLocation(
//               {
//                 latitude:
//                   currentLocation.latitude,

//                 longitude:
//                   currentLocation.longitude,
//               },
//             );

//             // MOVE CAMERA
//             cameraRef.current?.setCamera(
//               {
//                 centerCoordinate:
//                   [
//                     currentLocation.longitude,

//                     currentLocation.latitude,
//                   ],

//                 zoomLevel: 15,

//                 animationDuration: 1000,
//               },
//             );

//             // UPDATE ROUTE
//             if (
//               destinationLocation
//             ) {
//               getRoute(
//                 currentLocation.longitude,

//                 currentLocation.latitude,

//                 destinationLocation.longitude,

//                 destinationLocation.latitude,
//               );
//             }
//           }
//         }}>
//         <Text
//           style={
//             styles.gpsText
//           }>
//           ◎
//         </Text>
//       </TouchableOpacity>

//       {/* COMPASS BUTTON */}
//       <TouchableOpacity
//         style={
//           styles.compassButton
//         }>
//         <Text
//           style={
//             styles.compassText
//           }>
//           🧭
//         </Text>
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View
//         style={
//           styles.bottomCard
//         }>
//         <Text
//           style={styles.title}>
//           Route Details
//         </Text>

//         <Text
//           style={styles.text}>
//           Distance:
//           {' '}
//           {distance.toFixed(
//             2,
//           )}{' '}
//           km
//         </Text>

//         <Text
//           style={styles.text}>
//           Duration:
//           {' '}
//           {duration.toFixed(
//             0,
//           )}{' '}
//           min
//         </Text>

//         <Text
//           style={
//             styles.currentAddress
//           }>
//           Current Address:
//           {'\n'}
//           {currentAddress}
//         </Text>
//       </View>
//     </View>
//   );
// }

// const styles =
//   StyleSheet.create({
//     container: {
//       flex: 1,
//     },

//     map: {
//       flex: 1,
//     },

//     searchContainer: {
//       position:
//         'absolute',

//       top: 55,

//       left: 15,

//       right: 15,

//       zIndex: 999,
//     },
// locationEmoji: {
//   fontSize: 40,
// },
//     searchInputContainer:
//       {
//         flexDirection:
//           'row',

//         alignItems:
//           'center',

//         backgroundColor:
//           '#fff',

//         borderRadius: 30,

//         height: 55,

//         paddingHorizontal: 15,

//         elevation: 8,
//       },

//     icon: {
//       fontSize: 22,

//       marginRight: 10,
//     },

//     searchInput: {
//       flex: 1,

//       fontSize: 16,

//       color: '#000',
//     },

//     resultList: {
//       backgroundColor:
//         '#fff',

//       marginTop: 8,

//       borderRadius: 20,

//       maxHeight: 250,

//       elevation: 8,
//     },

//     resultItem: {
//       padding: 15,

//       borderBottomWidth: 1,

//       borderBottomColor:
//         '#eee',
//     },

//     resultText: {
//       color: '#000',

//       fontSize: 14,
//     },

//     markerContainer: {
//       alignItems:
//         'center',

//       justifyContent:
//         'center',
//     },

//     markerDot: {
//       width: 20,

//       height: 20,

//       borderRadius: 10,

//       backgroundColor:
//         '#007AFF',

//       borderWidth: 4,

//       borderColor:
//         '#fff',

//       elevation: 10,
//     },

//     markerLine: {
//       width: 4,

//       height: 20,

//       backgroundColor:
//         '#007AFF',
//     },

//     markerEmoji: {
//       fontSize: 30,

//       marginTop: -5,
//     },

//     satelliteButton: {
//       position:
//         'absolute',

//       right: 20,

//       bottom: 320,

//       width: 58,

//       height: 58,

//       borderRadius: 29,

//       backgroundColor:
//         '#fff',

//       justifyContent:
//         'center',

//       alignItems:
//         'center',

//       elevation: 8,
//     },

//     satelliteText: {
//       fontSize: 24,
//     },

//     gpsButton: {
//       position:
//         'absolute',

//       right: 20,

//       bottom: 250,

//       width: 58,

//       height: 58,

//       borderRadius: 29,

//       backgroundColor:
//         '#fff',

//       justifyContent:
//         'center',

//       alignItems:
//         'center',

//       elevation: 8,
//     },

//     gpsText: {
//       fontSize: 28,

//       color: '#007AFF',
//     },

//     compassButton: {
//       position:
//         'absolute',

//       right: 20,

//       bottom: 180,

//       width: 58,

//       height: 58,

//       borderRadius: 29,

//       backgroundColor:
//         '#fff',

//       justifyContent:
//         'center',

//       alignItems:
//         'center',

//       elevation: 8,
//     },

//     compassText: {
//       fontSize: 24,
//     },

//     bottomCard: {
//       position:
//         'absolute',

//       bottom: 20,

//       left: 15,

//       right: 15,

//       backgroundColor:
//         '#fff',

//       borderRadius: 25,

//       padding: 20,

//       elevation: 10,
//     },

//     title: {
//       fontSize: 20,

//       fontWeight: '700',

//       color: '#000',

//       marginBottom: 10,
//     },

//     text: {
//       fontSize: 16,

//       color: '#333',

//       marginBottom: 6,
//     },

//     currentAddress: {
//       marginTop: 10,

//       color: '#666',

//       fontSize: 13,

//       lineHeight: 20,
//     },
//   });

// import React, {useEffect, useRef, useState} from 'react';

// import {
//   View,
//   StyleSheet,
//   Text,
//   PermissionsAndroid,
//   Platform,
//   TouchableOpacity,
//   TextInput,
//   FlatList,
//   ActivityIndicator,
//   StatusBar,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// export default function MapScreen() {
//   const cameraRef = useRef<any>(null);

//   const searchTimeout = useRef<any>(null);

//   // SATELLITE MODE
//   const [isSatellite, setIsSatellite] =
//     useState(false);

//   // SEARCH
//   const [sourceText, setSourceText] =
//     useState('');

//   const [
//     destinationText,
//     setDestinationText,
//   ] = useState('');

//   const [activeInput, setActiveInput] =
//     useState('destination');

//   const [searchResults, setSearchResults] =
//     useState<any[]>([]);

//   const [isSearching, setIsSearching] =
//     useState(false);

//   // CURRENT LOCATION
//   const [currentLocation, setCurrentLocation] =
//     useState<any>(null);

//   // CURRENT ADDRESS
//   const [currentAddress, setCurrentAddress] =
//     useState('');

//   // SOURCE LOCATION
//   const [sourceLocation, setSourceLocation] =
//     useState<any>(null);

//   // DESTINATION LOCATION
//   const [
//     destinationLocation,
//     setDestinationLocation,
//   ] = useState<any>(null);

//   // ROUTE
//   const [routeCoordinates, setRouteCoordinates] =
//     useState<any[]>([]);

//   const [distance, setDistance] =
//     useState(0);

//   const [duration, setDuration] =
//     useState(0);

//   // LOCATION PERMISSION
//   useEffect(() => {
//     requestPermission();
//   }, []);

//   // LIVE TRACKING
//   useEffect(() => {
//     let watchId: any;

//     if (
//       Platform.OS === 'android'
//     ) {
//       watchId =
//         Geolocation.watchPosition(
//           position => {
//             const lat =
//               position.coords.latitude;

//             const lng =
//               position.coords.longitude;
// type LocationType = {
//   latitude: number;
//   longitude: number;
// };

//             const current = {
//               latitude: lat,
//               longitude: lng,
//             };

// const [sourceLocation, setSourceLocation] =
//   useState<LocationType | null>(null);

//             // setCurrentLocation(
//             //   current,
//             // );

//             // // FIRST TIME ONLY
//             // setSourceLocation(
//             //   prev =>
//             //     prev || current,
//             // );

//             setSourceLocation(
//   (prev: LocationType | null) =>
//     prev || current,
// );

//             getAddress(
//               lat,
//               lng,
//               true,
//             );
//           },

//           error => {
//             console.log(error);
//           },

//           {
//             enableHighAccuracy: true,
//             distanceFilter: 5,
//             interval: 3000,
//             fastestInterval: 2000,
//           },
//         );
//     }

//     return () => {
//       if (watchId) {
//         Geolocation.clearWatch(
//           watchId,
//         );
//       }
//     };
//   }, []);

//   // REQUEST LOCATION
//   const requestPermission =
//     async () => {
//       try {
//         if (
//           Platform.OS === 'android'
//         ) {
//           const granted =
//             await PermissionsAndroid.request(
//               PermissionsAndroid
//                 .PERMISSIONS
//                 .ACCESS_FINE_LOCATION,
//             );

//           if (
//             granted ===
//             PermissionsAndroid
//               .RESULTS.GRANTED
//           ) {
//             getCurrentLocation();
//           }
//         } else {
//           getCurrentLocation();
//         }
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   // GET CURRENT LOCATION
//   const getCurrentLocation =
//     () => {
//       Geolocation.getCurrentPosition(
//         position => {
//           const lat =
//             position.coords.latitude;

//           const lng =
//             position.coords.longitude;

//           const current = {
//             latitude: lat,
//             longitude: lng,
//           };

//           setCurrentLocation(
//             current,
//           );

//           setSourceLocation(
//             current,
//           );

//           setSourceText(
//             'Current Location',
//           );

//           getAddress(
//             lat,
//             lng,
//             true,
//           );

//           // MOVE CAMERA
//           cameraRef.current?.setCamera(
//             {
//               centerCoordinate: [
//                 lng,
//                 lat,
//               ],

//               zoomLevel: 15,

//               animationDuration: 1500,
//             },
//           );
//         },

//         error => {
//           console.log(error);
//         },

//         {
//           enableHighAccuracy: true,
//           timeout: 15000,
//           maximumAge: 10000,
//         },
//       );
//     };

//   // GET ADDRESS
//   const getAddress =
//     async (
//       lat: number,
//       lng: number,
//       isCurrent = false,
//     ) => {
//       try {
//         const response =
//           await axios.get(
//             'https://nominatim.openstreetmap.org/reverse',
//             {
//               params: {
//                 format: 'json',
//                 lat,
//                 lon: lng,
//               },

//               headers: {
//                 'User-Agent':
//                   'ReactNativeApp',
//               },
//             },
//           );

//         const address =
//           response.data
//             .display_name;

//         if (isCurrent) {
//           setCurrentAddress(
//             address,
//           );
//         }
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   // SEARCH LOCATION
//   const searchLocation =
//     async (
//       text: string,
//       type: string,
//     ) => {
//       if (type === 'source') {
//         setSourceText(text);
//       } else {
//         setDestinationText(
//           text,
//         );
//       }

//       setActiveInput(type);

//       if (
//         searchTimeout.current
//       ) {
//         clearTimeout(
//           searchTimeout.current,
//         );
//       }

//       if (
//         text.trim().length < 3
//       ) {
//         setSearchResults([]);

//         return;
//       }

//       searchTimeout.current =
//         setTimeout(
//           async () => {
//             try {
//               setIsSearching(
//                 true,
//               );

//               const response =
//                 await axios.get(
//                   'https://nominatim.openstreetmap.org/search',
//                   {
//                     params: {
//                       q: text,
//                       format:
//                         'json',
//                       addressdetails: 1,
//                       limit: 10,
//                     },

//                     headers: {
//                       'User-Agent':
//                         'ReactNativeApp',
//                     },
//                   },
//                 );

//               setSearchResults(
//                 response.data,
//               );
//             } catch (error) {
//               console.log(
//                 error,
//               );
//             } finally {
//               setIsSearching(
//                 false,
//               );
//             }
//           },
//           700,
//         );
//     };

//   // GET ROUTE
//   const getRoute =
//     async (
//       startLng: number,
//       startLat: number,
//       endLng: number,
//       endLat: number,
//     ) => {
//       try {
//         const response =
//           await axios.get(
//             `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`,
//           );

//         const route =
//           response.data
//             .routes[0];

//         setRouteCoordinates(
//           route.geometry
//             .coordinates,
//         );

//         setDistance(
//           route.distance /
//             1000,
//         );

//         setDuration(
//           route.duration / 60,
//         );
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   // SELECT LOCATION
//   const selectLocation = (
//     item: any,
//   ) => {
//     const lat = parseFloat(
//       item.lat,
//     );

//     const lng = parseFloat(
//       item.lon,
//     );

//     if (
//       activeInput ===
//       'source'
//     ) {
//       setSourceLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setSourceText(
//         item.display_name,
//       );

//       if (
//         destinationLocation
//       ) {
//         getRoute(
//           lng,
//           lat,

//           destinationLocation.longitude,

//           destinationLocation.latitude,
//         );
//       }
//     } else {
//       setDestinationLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setDestinationText(
//         item.display_name,
//       );

//       if (
//         sourceLocation
//       ) {
//         getRoute(
//           sourceLocation.longitude,

//           sourceLocation.latitude,

//           lng,

//           lat,
//         );
//       }
//     }

//     // MOVE CAMERA
//     cameraRef.current?.setCamera(
//       {
//         centerCoordinate: [
//           lng,
//           lat,
//         ],

//         zoomLevel: 13,

//         animationDuration: 1200,
//       },
//     );

//     setSearchResults([]);
//   };

//   // CLEAR DESTINATION
//   const clearDestination =
//     () => {
//       setDestinationText(
//         '',
//       );

//       setDestinationLocation(
//         null,
//       );

//       setRouteCoordinates([]);

//       setDistance(0);

//       setDuration(0);
//     };

//   return (
//     <View
//       style={styles.container}>
//       <StatusBar
//         translucent
//         backgroundColor="transparent"
//         barStyle="dark-content"
//       />

//       {/* SEARCH */}
//       <View
//         style={
//           styles.searchContainer
//         }>
//         {/* SOURCE */}
//         <View
//           style={
//             styles.searchInputContainer
//           }>
//           <Text
//             style={styles.icon}>
//             🟢
//           </Text>

//           <TextInput
//             placeholder="Source location"
//             placeholderTextColor="#666"
//             value={sourceText}
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'source',
//               )
//             }
//             style={
//               styles.searchInput
//             }
//           />
//         </View>

//         {/* DESTINATION */}
//         <View
//           style={[
//             styles.searchInputContainer,
//             {
//               marginTop: 10,
//             },
//           ]}>
//           <Text
//             style={styles.icon}>
//             📍
//           </Text>

//           <TextInput
//             placeholder="Destination location"
//             placeholderTextColor="#666"
//             value={
//               destinationText
//             }
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'destination',
//               )
//             }
//             style={
//               styles.searchInput
//             }
//           />

//           {isSearching && (
//             <ActivityIndicator
//               size="small"
//               color="#007AFF"
//             />
//           )}

//           {/* CLEAR */}
//           {destinationText.length >
//             0 && (
//             <TouchableOpacity
//               onPress={
//                 clearDestination
//               }>
//               <Text
//                 style={{
//                   fontSize: 18,
//                 }}>
//                 ✖
//               </Text>
//             </TouchableOpacity>
//           )}
//         </View>

//         {/* SEARCH RESULTS */}
//         {searchResults.length >
//           0 && (
//           <FlatList
//             data={
//               searchResults
//             }
//             keyExtractor={(
//               item,
//               index,
//             ) =>
//               index.toString()
//             }
//             style={
//               styles.resultList
//             }
//             keyboardShouldPersistTaps="handled"
//             renderItem={({
//               item,
//             }) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectLocation(
//                     item,
//                   )
//                 }>
//                 <Text
//                   style={
//                     styles.resultText
//                   }>
//                   {
//                     item.display_name
//                   }
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         )}
//       </View>

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle={
//           isSatellite
//             ? {
//                 version: 8,

//                 sources: {
//                   satellite:
//                     {
//                       type:
//                         'raster',

//                       tiles:
//                         [
//                           'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
//                         ],

//                       tileSize: 256,
//                     },
//                 },

//                 layers: [
//                   {
//                     id: 'satellite',

//                     type:
//                       'raster',

//                     source:
//                       'satellite',
//                   },
//                 ],
//               }
//             : 'https://tiles.openfreemap.org/styles/liberty'
//         }
//         logoEnabled={false}
//         compassEnabled={true}>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={13}
//           centerCoordinate={
//             sourceLocation
//               ? [
//                   sourceLocation.longitude,

//                   sourceLocation.latitude,
//                 ]
//               : [
//                   88.3639,
//                   22.5726,
//                 ]
//           }
//         />

//         {/* AREA CIRCLE */}
//         {destinationLocation && (
//           <MapLibreGL.ShapeSource
//             id="circleSource"
//             shape={{
//               type:
//                 'Feature',

//               properties:
//                 {},

//               geometry: {
//                 type:
//                   'Point',

//                 coordinates:
//                   [
//                     destinationLocation.longitude,

//                     destinationLocation.latitude,
//                   ],
//               },
//             }}>
//             <MapLibreGL.CircleLayer
//               id="circleLayer"
//               style={{
//                 circleRadius: 80,

//                 circleColor:
//                   'rgba(0,122,255,0.15)',

//                 circleStrokeWidth: 2,

//                 circleStrokeColor:
//                   'rgba(0,122,255,0.5)',
//               }}
//             />
//           </MapLibreGL.ShapeSource>
//         )}

//         {/* ROUTE */}
//         {sourceLocation &&
//           destinationLocation &&
//           routeCoordinates.length >
//             0 && (
//             <MapLibreGL.ShapeSource
//               id="routeSource"
//               shape={{
//                 type:
//                   'Feature',

//                 properties:
//                   {},

//                 geometry: {
//                   type:
//                     'LineString',

//                   coordinates:
//                     routeCoordinates,
//                 },
//               }}>
//               <MapLibreGL.LineLayer
//                 id="routeLayer"
//                 style={{
//                   lineColor:
//                     '#007AFF',

//                   lineWidth: 6,

//                   lineOpacity: 0.9,

//                   lineCap:
//                     'round',

//                   lineJoin:
//                     'round',
//                 }}
//               />
//             </MapLibreGL.ShapeSource>
//           )}

//         {/* CURRENT LIVE SOURCE MARKER */}
//         {sourceLocation && (
//           <MapLibreGL.PointAnnotation
//             id="sourceMarker"
//             coordinate={[
//               sourceLocation.longitude,

//               sourceLocation.latitude,
//             ]}>
//             <View
//               style={
//                 styles.markerContainer
//               }>
//               <View
//                 style={
//                   styles.markerDot
//                 }
//               />

//               <View
//                 style={
//                   styles.markerLine
//                 }
//               />
//             </View>
//           </MapLibreGL.PointAnnotation>
//         )}

//         {/* DRAGGABLE DESTINATION MARKER */}
//         {destinationLocation && (
//           <MapLibreGL.PointAnnotation
//             id="selectedLocation"
//             coordinate={[
//               destinationLocation.longitude,

//               destinationLocation.latitude,
//             ]}
//             draggable
//             onDragEnd={e => {
//               const coords =
//                 e.geometry
//                   .coordinates;

//               const lng =
//                 coords[0];

//               const lat =
//                 coords[1];

//               setDestinationLocation(
//                 {
//                   latitude:
//                     lat,

//                   longitude:
//                     lng,
//                 },
//               );

//               if (
//                 sourceLocation
//               ) {
//                 getRoute(
//                   sourceLocation.longitude,

//                   sourceLocation.latitude,

//                   lng,

//                   lat,
//                 );
//               }
//             }}>
//             <View
//               style={
//                 styles.markerContainer
//               }>
//               <View
//                 style={
//                   styles.markerDot
//                 }
//               />

//               <View
//                 style={
//                   styles.markerLine
//                 }
//               />

//               <Text
//                 style={
//                   styles.markerEmoji
//                 }>
//                 📍
//               </Text>
//             </View>
//           </MapLibreGL.PointAnnotation>
//         )}
//       </MapLibreGL.MapView>

//       {/* SATELLITE BUTTON */}
//       <TouchableOpacity
//         style={
//           styles.satelliteButton
//         }
//         onPress={() =>
//           setIsSatellite(
//             !isSatellite,
//           )
//         }>
//         <Text
//           style={
//             styles.satelliteText
//           }>
//           {isSatellite
//             ? '🗺️'
//             : '🛰️'}
//         </Text>
//       </TouchableOpacity>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={() => {
//           if (
//             currentLocation
//           ) {
//             // UPDATE SOURCE MARKER
//             setSourceLocation(
//               {
//                 latitude:
//                   currentLocation.latitude,

//                 longitude:
//                   currentLocation.longitude,
//               },
//             );

//             // MOVE CAMERA
//             cameraRef.current?.setCamera(
//               {
//                 centerCoordinate:
//                   [
//                     currentLocation.longitude,

//                     currentLocation.latitude,
//                   ],

//                 zoomLevel: 15,

//                 animationDuration: 1000,
//               },
//             );

//             // UPDATE ROUTE
//             if (
//               destinationLocation
//             ) {
//               getRoute(
//                 currentLocation.longitude,

//                 currentLocation.latitude,

//                 destinationLocation.longitude,

//                 destinationLocation.latitude,
//               );
//             }
//           }
//         }}>
//         <Text
//           style={
//             styles.gpsText
//           }>
//           ◎
//         </Text>
//       </TouchableOpacity>

//       {/* COMPASS BUTTON */}
//       <TouchableOpacity
//         style={
//           styles.compassButton
//         }>
//         <Text
//           style={
//             styles.compassText
//           }>
//           🧭
//         </Text>
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View
//         style={
//           styles.bottomCard
//         }>
//         <Text
//           style={styles.title}>
//           Route Details
//         </Text>

//         <Text
//           style={styles.text}>
//           Distance:
//           {' '}
//           {distance.toFixed(
//             2,
//           )}{' '}
//           km
//         </Text>

//         <Text
//           style={styles.text}>
//           Duration:
//           {' '}
//           {duration.toFixed(
//             0,
//           )}{' '}
//           min
//         </Text>

//         <Text
//           style={
//             styles.currentAddress
//           }>
//           Current Address:
//           {'\n'}
//           {currentAddress}
//         </Text>
//       </View>
//     </View>
//   );
// }

// const styles =
//   StyleSheet.create({
//     container: {
//       flex: 1,
//     },

//     map: {
//       flex: 1,
//     },

//     searchContainer: {
//       position:
//         'absolute',

//       top: 55,

//       left: 15,

//       right: 15,

//       zIndex: 999,
//     },

//     searchInputContainer:
//       {
//         flexDirection:
//           'row',

//         alignItems:
//           'center',

//         backgroundColor:
//           '#fff',

//         borderRadius: 30,

//         height: 55,

//         paddingHorizontal: 15,

//         elevation: 8,
//       },

//     icon: {
//       fontSize: 22,

//       marginRight: 10,
//     },

//     searchInput: {
//       flex: 1,

//       fontSize: 16,

//       color: '#000',
//     },

//     resultList: {
//       backgroundColor:
//         '#fff',

//       marginTop: 8,

//       borderRadius: 20,

//       maxHeight: 250,

//       elevation: 8,
//     },

//     resultItem: {
//       padding: 15,

//       borderBottomWidth: 1,

//       borderBottomColor:
//         '#eee',
//     },

//     resultText: {
//       color: '#000',

//       fontSize: 14,
//     },

//     markerContainer: {
//       alignItems:
//         'center',

//       justifyContent:
//         'center',
//     },

//     markerDot: {
//       width: 20,

//       height: 20,

//       borderRadius: 10,

//       backgroundColor:
//         '#007AFF',

//       borderWidth: 4,

//       borderColor:
//         '#fff',

//       elevation: 10,
//     },

//     markerLine: {
//       width: 4,

//       height: 20,

//       backgroundColor:
//         '#007AFF',
//     },

//     markerEmoji: {
//       fontSize: 30,

//       marginTop: -5,
//     },

//     satelliteButton: {
//       position:
//         'absolute',

//       right: 20,

//       bottom: 320,

//       width: 58,

//       height: 58,

//       borderRadius: 29,

//       backgroundColor:
//         '#fff',

//       justifyContent:
//         'center',

//       alignItems:
//         'center',

//       elevation: 8,
//     },

//     satelliteText: {
//       fontSize: 24,
//     },

//     gpsButton: {
//       position:
//         'absolute',

//       right: 20,

//       bottom: 250,

//       width: 58,

//       height: 58,

//       borderRadius: 29,

//       backgroundColor:
//         '#fff',

//       justifyContent:
//         'center',

//       alignItems:
//         'center',

//       elevation: 8,
//     },

//     gpsText: {
//       fontSize: 28,

//       color: '#007AFF',
//     },

//     compassButton: {
//       position:
//         'absolute',

//       right: 20,

//       bottom: 180,

//       width: 58,

//       height: 58,

//       borderRadius: 29,

//       backgroundColor:
//         '#fff',

//       justifyContent:
//         'center',

//       alignItems:
//         'center',

//       elevation: 8,
//     },

//     compassText: {
//       fontSize: 24,
//     },

//     bottomCard: {
//       position:
//         'absolute',

//       bottom: 20,

//       left: 15,

//       right: 15,

//       backgroundColor:
//         '#fff',

//       borderRadius: 25,

//       padding: 20,

//       elevation: 10,
//     },

//     title: {
//       fontSize: 20,

//       fontWeight: '700',

//       color: '#000',

//       marginBottom: 10,
//     },

//     text: {
//       fontSize: 16,

//       color: '#333',

//       marginBottom: 6,
//     },

//     currentAddress: {
//       marginTop: 10,

//       color: '#666',

//       fontSize: 13,

//       lineHeight: 20,
//     },
//   });

//working in progress10

// import React, {useEffect, useRef, useState} from 'react';

// import {
//   View,
//   StyleSheet,
//   Text,
//   PermissionsAndroid,
//   Platform,
//  TouchableOpacity,
//   TextInput,
//   FlatList,
//   ActivityIndicator,
//   StatusBar,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// export default function MapScreen() {
//   const cameraRef = useRef<any>(null);

//   const searchTimeout = useRef<any>(null);

//   // SATELLITE
//   const [isSatellite, setIsSatellite] =
//     useState(false);

//   // SEARCH
//   const [sourceText, setSourceText] =
//     useState('');

//   const [
//     destinationText,
//     setDestinationText,
//   ] = useState('');

//   const [activeInput, setActiveInput] =
//     useState('destination');

//   const [searchResults, setSearchResults] =
//     useState<any[]>([]);

//   const [isSearching, setIsSearching] =
//     useState(false);

//   // CURRENT LOCATION
//   const [currentLocation, setCurrentLocation] =
//     useState<any>(null);

//   // CURRENT ADDRESS
//   const [currentAddress, setCurrentAddress] =
//     useState('');

//   // SOURCE LOCATION
//   const [sourceLocation, setSourceLocation] =
//     useState<any>(null);

//   // DESTINATION LOCATION
//   const [
//     destinationLocation,
//     setDestinationLocation,
//   ] = useState<any>(null);

//   // ROUTE
//   const [routeCoordinates, setRouteCoordinates] =
//     useState<any[]>([]);

//   const [distance, setDistance] =
//     useState(0);

//   const [duration, setDuration] =
//     useState(0);

//   useEffect(() => {
//     requestPermission();
//   }, []);

//   // LOCATION PERMISSION
//   const requestPermission = async () => {
//     try {
//       if (Platform.OS === 'android') {
//         const granted =
//           await PermissionsAndroid.request(
//             PermissionsAndroid.PERMISSIONS
//               .ACCESS_FINE_LOCATION,
//           );

//         if (
//           granted ===
//           PermissionsAndroid.RESULTS.GRANTED
//         ) {
//           getCurrentLocation();
//         }
//       } else {
//         getCurrentLocation();
//       }
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   // GET CURRENT LOCATION
//   const getCurrentLocation = () => {
//     Geolocation.getCurrentPosition(
//       position => {
//         const lat =
//           position.coords.latitude;

//         const lng =
//           position.coords.longitude;

//         const current = {
//           latitude: lat,
//           longitude: lng,
//         };

//         setCurrentLocation(current);

//         setSourceLocation(current);

//         setSourceText(
//           'Current Location',
//         );

//         getAddress(
//           lat,
//           lng,
//           true,
//         );

//         cameraRef.current?.setCamera({
//           centerCoordinate: [lng, lat],
//           zoomLevel: 14,
//           animationDuration: 1500,
//         });
//       },

//       error => {
//         console.log(error);
//       },

//       {
//         enableHighAccuracy: true,
//         timeout: 15000,
//         maximumAge: 10000,
//       },
//     );
//   };

//   // GET ADDRESS
//   const getAddress = async (
//     lat: number,
//     lng: number,
//     isCurrent = false,
//   ) => {
//     try {
//       const response = await axios.get(
//         'https://nominatim.openstreetmap.org/reverse',
//         {
//           params: {
//             format: 'json',
//             lat,
//             lon: lng,
//           },

//           headers: {
//             'User-Agent':
//               'ReactNativeApp',
//           },
//         },
//       );

//       const address =
//         response.data.display_name;

//       if (isCurrent) {
//         setCurrentAddress(address);
//       }
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   // SEARCH LOCATION
//   const searchLocation = async (
//     text: string,
//     type: string,
//   ) => {
//     if (type === 'source') {
//       setSourceText(text);
//     } else {
//       setDestinationText(text);
//     }

//     setActiveInput(type);

//     if (searchTimeout.current) {
//       clearTimeout(
//         searchTimeout.current,
//       );
//     }

//     if (text.trim().length < 3) {
//       setSearchResults([]);
//       return;
//     }

//     searchTimeout.current =
//       setTimeout(async () => {
//         try {
//           setIsSearching(true);

//           const response =
//             await axios.get(
//               'https://nominatim.openstreetmap.org/search',
//               {
//                 params: {
//                   q: text,
//                   format: 'json',
//                   addressdetails: 1,
//                   limit: 10,
//                 },

//                 headers: {
//                   'User-Agent':
//                     'ReactNativeApp',
//                 },
//               },
//             );

//           setSearchResults(
//             response.data,
//           );
//         } catch (error) {
//           console.log(error);
//         } finally {
//           setIsSearching(false);
//         }
//       }, 700);
//   };

//   // GET ROUTE
//   const getRoute = async (
//     startLng: number,
//     startLat: number,
//     endLng: number,
//     endLat: number,
//   ) => {
//     try {
//       const response = await axios.get(
//         `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`,
//       );

//       const route =
//         response.data.routes[0];

//       setRouteCoordinates(
//         route.geometry.coordinates,
//       );

//       setDistance(
//         route.distance / 1000,
//       );

//       setDuration(
//         route.duration / 60,
//       );
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   // SELECT LOCATION
//   const selectLocation = (
//     item: any,
//   ) => {
//     const lat = parseFloat(item.lat);

//     const lng = parseFloat(item.lon);

//     if (activeInput === 'source') {
//       setSourceLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setSourceText(
//         item.display_name,
//       );

//       if (destinationLocation) {
//         getRoute(
//           lng,
//           lat,
//           destinationLocation.longitude,
//           destinationLocation.latitude,
//         );
//       }
//     } else {
//       setDestinationLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setDestinationText(
//         item.display_name,
//       );

//       if (sourceLocation) {
//         getRoute(
//           sourceLocation.longitude,
//           sourceLocation.latitude,
//           lng,
//           lat,
//         );
//       }
//     }

//     cameraRef.current?.setCamera({
//       centerCoordinate: [lng, lat],
//       zoomLevel: 13,
//       animationDuration: 1200,
//     });

//     setSearchResults([]);
//   };

//   // CLEAR DESTINATION
//   const clearDestination = () => {
//     setDestinationText('');

//     setDestinationLocation(null);

//     setRouteCoordinates([]);

//     setDistance(0);

//     setDuration(0);
//   };

//   return (
//     <View style={styles.container}>
//       <StatusBar
//         translucent
//         backgroundColor="transparent"
//         barStyle="dark-content"
//       />

//       {/* SEARCH */}
//       <View style={styles.searchContainer}>
//         {/* SOURCE */}
//         <View
//           style={
//             styles.searchInputContainer
//           }>
//           <Text style={styles.icon}>
//             🟢
//           </Text>

//           <TextInput
//             placeholder="Source location"
//             placeholderTextColor="#666"
//             value={sourceText}
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'source',
//               )
//             }
//             style={styles.searchInput}
//           />
//         </View>

//         {/* DESTINATION */}
//         <View
//           style={[
//             styles.searchInputContainer,
//             {
//               marginTop: 10,
//             },
//           ]}>
//           <Text style={styles.icon}>
//             📍
//           </Text>

//           <TextInput
//             placeholder="Destination location"
//             placeholderTextColor="#666"
//             value={destinationText}
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'destination',
//               )
//             }
//             style={styles.searchInput}
//           />

//           {isSearching && (
//             <ActivityIndicator
//               size="small"
//               color="#007AFF"
//             />
//           )}

//           {/* CLEAR */}
//           {destinationText.length >
//             0 && (
//             <TouchableOpacity
//               onPress={
//                 clearDestination
//               }>
//               <Text
//                 style={{
//                   fontSize: 18,
//                 }}>
//                 ✖
//               </Text>
//             </TouchableOpacity>
//           )}
//         </View>

//         {/* SEARCH RESULTS */}
//         {searchResults.length >
//           0 && (
//           <FlatList
//             data={searchResults}
//             keyExtractor={(
//               item,
//               index,
//             ) => index.toString()}
//             style={styles.resultList}
//             keyboardShouldPersistTaps="handled"
//             renderItem={({item}) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectLocation(
//                     item,
//                   )
//                 }>
//                 <Text
//                   style={
//                     styles.resultText
//                   }>
//                   {item.display_name}
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         )}
//       </View>

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle={
//           isSatellite
//             ? {
//                 version: 8,

//                 sources: {
//                   satellite: {
//                     type: 'raster',

//                     tiles: [
//                       'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
//                     ],

//                     tileSize: 256,
//                   },
//                 },

//                 layers: [
//                   {
//                     id: 'satellite',
//                     type: 'raster',
//                     source: 'satellite',
//                   },
//                 ],
//               }
//             : 'https://tiles.openfreemap.org/styles/liberty'
//         }
//         logoEnabled={false}
//         compassEnabled={true}>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={13}
//           centerCoordinate={
//             sourceLocation
//               ? [
//                   sourceLocation.longitude,
//                   sourceLocation.latitude,
//                 ]
//               : [88.3639, 22.5726]
//           }
//         />

//         {/* LIVE AREA CIRCLE */}
//         {destinationLocation && (
//           <MapLibreGL.ShapeSource
//             id="circleSource"
//             shape={{
//               type: 'Feature',

//               properties: {},

//               geometry: {
//                 type: 'Point',

//                 coordinates: [
//                   destinationLocation.longitude,
//                   destinationLocation.latitude,
//                 ],
//               },
//             }}>
//             <MapLibreGL.CircleLayer
//               id="circleLayer"
//               style={{
//                 circleRadius: 80,

//                 circleColor:
//                   'rgba(0,122,255,0.15)',

//                 circleStrokeWidth: 2,

//                 circleStrokeColor:
//                   'rgba(0,122,255,0.5)',
//               }}
//             />
//           </MapLibreGL.ShapeSource>
//         )}

//         {/* ROUTE */}
//         {sourceLocation &&
//           destinationLocation &&
//           routeCoordinates.length >
//             0 && (
//             <MapLibreGL.ShapeSource
//               id="routeSource"
//               shape={{
//                 type: 'Feature',
//                 properties: {},
//                 geometry: {
//                   type: 'LineString',
//                   coordinates:
//                     routeCoordinates,
//                 },
//               }}>
//               <MapLibreGL.LineLayer
//                 id="routeLayer"
//                 style={{
//                   lineColor: '#007AFF',
//                   lineWidth: 6,
//                   lineOpacity: 0.9,
//                   lineCap: 'round',
//                   lineJoin: 'round',
//                 }}
//               />
//             </MapLibreGL.ShapeSource>
//           )}

//         {/* SOURCE MARKER */}
//         {sourceLocation && (
//           <MapLibreGL.PointAnnotation
//             id="sourceMarker"
//             coordinate={[
//               sourceLocation.longitude,
//               sourceLocation.latitude,
//             ]}>
//             <View
//               style={
//                 styles.markerContainer
//               }>
//               <View
//                 style={
//                   styles.markerDot
//                 }
//               />

//               <View
//                 style={
//                   styles.markerLine
//                 }
//               />
//             </View>
//           </MapLibreGL.PointAnnotation>
//         )}

//         {/* DRAGGABLE DESTINATION MARKER */}
//         {destinationLocation && (
//           <MapLibreGL.PointAnnotation
//             id="selectedLocation"
//             coordinate={[
//               destinationLocation.longitude,
//               destinationLocation.latitude,
//             ]}
//             draggable
//             onDragEnd={e => {
//               const coords =
//                 e.geometry.coordinates;

//               const lng =
//                 coords[0];

//               const lat =
//                 coords[1];

//               setDestinationLocation({
//                 latitude: lat,
//                 longitude: lng,
//               });

//               if (sourceLocation) {
//                 getRoute(
//                   sourceLocation.longitude,
//                   sourceLocation.latitude,
//                   lng,
//                   lat,
//                 );
//               }
//             }}>
//             <View
//               style={
//                 styles.markerContainer
//               }>
//               <View
//                 style={
//                   styles.markerDot
//                 }
//               />

//               <View
//                 style={
//                   styles.markerLine
//                 }
//               />

//               <Text
//                 style={
//                   styles.markerEmoji
//                 }>
//                 📍
//               </Text>
//             </View>
//           </MapLibreGL.PointAnnotation>
//         )}
//       </MapLibreGL.MapView>

//       {/* SATELLITE BUTTON */}
//       <TouchableOpacity
//         style={styles.satelliteButton}
//         onPress={() =>
//           setIsSatellite(
//             !isSatellite,
//           )
//         }>
//         <Text
//           style={styles.satelliteText}>
//           {isSatellite
//             ? '🗺️'
//             : '🛰️'}
//         </Text>
//       </TouchableOpacity>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={() => {
//           if (currentLocation) {
//             cameraRef.current?.setCamera({
//               centerCoordinate: [
//                 currentLocation.longitude,
//                 currentLocation.latitude,
//               ],

//               zoomLevel: 15,

//               animationDuration: 1000,
//             });
//           }
//         }}>
//         <Text style={styles.gpsText}>
//           ◎
//         </Text>
//       </TouchableOpacity>

//       {/* COMPASS BUTTON */}
//       <TouchableOpacity
//         style={styles.compassButton}>
//         <Text
//           style={styles.compassText}>
//           🧭
//         </Text>
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View style={styles.bottomCard}>
//         <Text style={styles.title}>
//           Route Details
//         </Text>

//         <Text style={styles.text}>
//           Distance:{' '}
//           {distance.toFixed(2)} km
//         </Text>

//         <Text style={styles.text}>
//           Duration:{' '}
//           {duration.toFixed(0)} min
//         </Text>

//         <Text
//           style={styles.currentAddress}>
//           Current Address:
//           {'\n'}
//           {currentAddress}
//         </Text>
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     flex: 1,
//   },

//   searchContainer: {
//     position: 'absolute',
//     top: 55,
//     left: 15,
//     right: 15,
//     zIndex: 999,
//   },

//   searchInputContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#fff',
//     borderRadius: 30,
//     height: 55,
//     paddingHorizontal: 15,
//     elevation: 8,
//   },

//   icon: {
//     fontSize: 22,
//     marginRight: 10,
//   },

//   searchInput: {
//     flex: 1,
//     fontSize: 16,
//     color: '#000',
//   },

//   resultList: {
//     backgroundColor: '#fff',
//     marginTop: 8,
//     borderRadius: 20,
//     maxHeight: 250,
//     elevation: 8,
//   },

//   resultItem: {
//     padding: 15,
//     borderBottomWidth: 1,
//     borderBottomColor: '#eee',
//   },

//   resultText: {
//     color: '#000',
//     fontSize: 14,
//   },

//   markerContainer: {
//     alignItems: 'center',
//     justifyContent: 'center',
//   },

//   markerDot: {
//     width: 20,
//     height: 20,

//     borderRadius: 10,

//     backgroundColor: '#007AFF',

//     borderWidth: 4,

//     borderColor: '#fff',

//     elevation: 10,
//   },

//   markerLine: {
//     width: 4,
//     height: 20,

//     backgroundColor: '#007AFF',
//   },

//   markerEmoji: {
//     fontSize: 30,

//     marginTop: -5,
//   },

//   satelliteButton: {
//     position: 'absolute',
//     right: 20,
//     bottom: 320,

//     width: 58,
//     height: 58,

//     borderRadius: 29,

//     backgroundColor: '#fff',

//     justifyContent: 'center',
//     alignItems: 'center',

//     elevation: 8,
//   },

//   satelliteText: {
//     fontSize: 24,
//   },

//   gpsButton: {
//     position: 'absolute',
//     right: 20,
//     bottom: 250,

//     width: 58,
//     height: 58,

//     borderRadius: 29,

//     backgroundColor: '#fff',

//     justifyContent: 'center',
//     alignItems: 'center',

//     elevation: 8,
//   },

//   gpsText: {
//     fontSize: 28,
//     color: '#007AFF',
//   },

//   compassButton: {
//     position: 'absolute',
//     right: 20,
//     bottom: 180,

//     width: 58,
//     height: 58,

//     borderRadius: 29,

//     backgroundColor: '#fff',

//     justifyContent: 'center',
//     alignItems: 'center',

//     elevation: 8,
//   },

//   compassText: {
//     fontSize: 24,
//   },

//   bottomCard: {
//     position: 'absolute',
//     bottom: 20,
//     left: 15,
//     right: 15,

//     backgroundColor: '#fff',

//     borderRadius: 25,

//     padding: 20,

//     elevation: 10,
//   },

//   title: {
//     fontSize: 20,
//     fontWeight: '700',
//     color: '#000',
//     marginBottom: 10,
//   },

//   text: {
//     fontSize: 16,
//     color: '#333',
//     marginBottom: 6,
//   },

//   currentAddress: {
//     marginTop: 10,
//     color: '#666',
//     fontSize: 13,
//     lineHeight: 20,
//   },
// });

// import React, {useEffect, useRef, useState} from 'react';

// import {
//   View,
//   StyleSheet,
//   Text,
//   PermissionsAndroid,
//   Platform,
//   TouchableOpacity,
//   TextInput,
//   FlatList,
//   ActivityIndicator,
//   StatusBar,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// export default function MapScreen() {
//   const cameraRef = useRef<any>(null);

//   const searchTimeout = useRef<any>(null);

//   // SATELLITE
//   const [isSatellite, setIsSatellite] =
//     useState(false);

//   // SEARCH
//   const [sourceText, setSourceText] =
//     useState('');

//   const [
//     destinationText,
//     setDestinationText,
//   ] = useState('');

//   const [activeInput, setActiveInput] =
//     useState('destination');

//   const [searchResults, setSearchResults] =
//     useState<any[]>([]);

//   const [isSearching, setIsSearching] =
//     useState(false);

//   // CURRENT LOCATION
//   const [currentLocation, setCurrentLocation] =
//     useState<any>(null);

//   // CURRENT ADDRESS
//   const [currentAddress, setCurrentAddress] =
//     useState('');

//   // SOURCE LOCATION
//   const [sourceLocation, setSourceLocation] =
//     useState<any>(null);

//   // DESTINATION LOCATION
//   const [
//     destinationLocation,
//     setDestinationLocation,
//   ] = useState<any>(null);

//   // ROUTE
//   const [routeCoordinates, setRouteCoordinates] =
//     useState<any[]>([]);

//   const [distance, setDistance] =
//     useState(0);

//   const [duration, setDuration] =
//     useState(0);

//   useEffect(() => {
//     requestPermission();
//   }, []);

//   // LOCATION PERMISSION
//   const requestPermission = async () => {
//     try {
//       if (Platform.OS === 'android') {
//         const granted =
//           await PermissionsAndroid.request(
//             PermissionsAndroid.PERMISSIONS
//               .ACCESS_FINE_LOCATION,
//           );

//         if (
//           granted ===
//           PermissionsAndroid.RESULTS.GRANTED
//         ) {
//           getCurrentLocation();
//         }
//       } else {
//         getCurrentLocation();
//       }
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   // GET CURRENT LOCATION
//   const getCurrentLocation = () => {
//     Geolocation.getCurrentPosition(
//       position => {
//         const lat =
//           position.coords.latitude;

//         const lng =
//           position.coords.longitude;

//         const current = {
//           latitude: lat,
//           longitude: lng,
//         };

//         setCurrentLocation(current);

//         setSourceLocation(current);

//         setSourceText(
//           'Current Location',
//         );

//         getAddress(
//           lat,
//           lng,
//           true,
//         );

//         cameraRef.current?.setCamera({
//           centerCoordinate: [lng, lat],
//           zoomLevel: 14,
//           animationDuration: 1500,
//         });
//       },

//       error => {
//         console.log(error);
//       },

//       {
//         enableHighAccuracy: true,
//         timeout: 15000,
//         maximumAge: 10000,
//       },
//     );
//   };

//   // GET ADDRESS
//   const getAddress = async (
//     lat: number,
//     lng: number,
//     isCurrent = false,
//   ) => {
//     try {
//       const response = await axios.get(
//         'https://nominatim.openstreetmap.org/reverse',
//         {
//           params: {
//             format: 'json',
//             lat,
//             lon: lng,
//           },

//           headers: {
//             'User-Agent':
//               'ReactNativeApp',
//           },
//         },
//       );

//       const address =
//         response.data.display_name;

//       if (isCurrent) {
//         setCurrentAddress(address);
//       }
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   // SEARCH LOCATION
//   const searchLocation = async (
//     text: string,
//     type: string,
//   ) => {
//     if (type === 'source') {
//       setSourceText(text);
//     } else {
//       setDestinationText(text);
//     }

//     setActiveInput(type);

//     if (searchTimeout.current) {
//       clearTimeout(
//         searchTimeout.current,
//       );
//     }

//     if (text.trim().length < 3) {
//       setSearchResults([]);
//       return;
//     }

//     searchTimeout.current =
//       setTimeout(async () => {
//         try {
//           setIsSearching(true);

//           const response =
//             await axios.get(
//               'https://nominatim.openstreetmap.org/search',
//               {
//                 params: {
//                   q: text,
//                   format: 'json',
//                   addressdetails: 1,
//                   limit: 10,
//                 },

//                 headers: {
//                   'User-Agent':
//                     'ReactNativeApp',
//                 },
//               },
//             );

//           setSearchResults(
//             response.data,
//           );
//         } catch (error) {
//           console.log(error);
//         } finally {
//           setIsSearching(false);
//         }
//       }, 700);
//   };

//   // GET ROUTE
//   const getRoute = async (
//     startLng: number,
//     startLat: number,
//     endLng: number,
//     endLat: number,
//   ) => {
//     try {
//       const response = await axios.get(
//         `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`,
//       );

//       const route =
//         response.data.routes[0];

//       setRouteCoordinates(
//         route.geometry.coordinates,
//       );

//       setDistance(
//         route.distance / 1000,
//       );

//       setDuration(
//         route.duration / 60,
//       );
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   // SELECT LOCATION
//   const selectLocation = (
//     item: any,
//   ) => {
//     const lat = parseFloat(item.lat);

//     const lng = parseFloat(item.lon);

//     if (activeInput === 'source') {
//       setSourceLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setSourceText(
//         item.display_name,
//       );

//       if (destinationLocation) {
//         getRoute(
//           lng,
//           lat,
//           destinationLocation.longitude,
//           destinationLocation.latitude,
//         );
//       }
//     } else {
//       setDestinationLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setDestinationText(
//         item.display_name,
//       );

//       if (sourceLocation) {
//         getRoute(
//           sourceLocation.longitude,
//           sourceLocation.latitude,
//           lng,
//           lat,
//         );
//       }
//     }

//     cameraRef.current?.setCamera({
//       centerCoordinate: [lng, lat],
//       zoomLevel: 13,
//       animationDuration: 1200,
//     });

//     setSearchResults([]);
//   };

//   return (
//     <View style={styles.container}>
//       <StatusBar
//         translucent
//         backgroundColor="transparent"
//         barStyle="dark-content"
//       />

//       {/* SEARCH */}
//       <View style={styles.searchContainer}>
//         {/* SOURCE */}
//         <View
//           style={
//             styles.searchInputContainer
//           }>
//           <Text style={styles.icon}>
//             🟢
//           </Text>

//           <TextInput
//             placeholder="Source location"
//             placeholderTextColor="#666"
//             value={sourceText}
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'source',
//               )
//             }
//             style={styles.searchInput}
//           />
//         </View>

//         {/* DESTINATION */}
//         <View
//           style={[
//             styles.searchInputContainer,
//             {
//               marginTop: 10,
//             },
//           ]}>
//           <Text style={styles.icon}>
//             📍
//           </Text>

//           <TextInput
//             placeholder="Destination location"
//             placeholderTextColor="#666"
//             value={destinationText}
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'destination',
//               )
//             }
//             style={styles.searchInput}
//           />

//           {/* LOADING */}
//           {isSearching && (
//             <ActivityIndicator
//               size="small"
//               color="#007AFF"
//             />
//           )}

//           {/* CLEAR */}
//           {destinationText.length >
//             0 && (
//             <TouchableOpacity
//               onPress={() => {
//                 setDestinationText(
//                   '',
//                 );

//                 setDestinationLocation(
//                   null,
//                 );

//                 setRouteCoordinates(
//                   [],
//                 );

//                 setDistance(0);

//                 setDuration(0);
//               }}>
//               <Text
//                 style={{
//                   fontSize: 18,
//                 }}>
//                 ✖
//               </Text>
//             </TouchableOpacity>
//           )}
//         </View>

//         {/* SEARCH RESULTS */}
//         {searchResults.length >
//           0 && (
//           <FlatList
//             data={searchResults}
//             keyExtractor={(
//               item,
//               index,
//             ) => index.toString()}
//             style={styles.resultList}
//             keyboardShouldPersistTaps="handled"
//             renderItem={({item}) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectLocation(
//                     item,
//                   )
//                 }>
//                 <Text
//                   style={
//                     styles.resultText
//                   }>
//                   {item.display_name}
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         )}
//       </View>

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle={
//           isSatellite
//             ? {
//                 version: 8,

//                 sources: {
//                   satellite: {
//                     type: 'raster',

//                     tiles: [
//                       'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
//                     ],

//                     tileSize: 256,
//                   },
//                 },

//                 layers: [
//                   {
//                     id: 'satellite',
//                     type: 'raster',
//                     source: 'satellite',
//                   },
//                 ],
//               }
//             : 'https://tiles.openfreemap.org/styles/liberty'
//         }
//         logoEnabled={false}
//         compassEnabled={true}>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={13}
//           centerCoordinate={
//             sourceLocation
//               ? [
//                   sourceLocation.longitude,
//                   sourceLocation.latitude,
//                 ]
//               : [88.3639, 22.5726]
//           }
//         />

//         {/* LIVE AREA CIRCLE */}
//         {destinationLocation && (
//           <MapLibreGL.ShapeSource
//             id="circleSource"
//             shape={{
//               type: 'Feature',

//               properties: {},

//               geometry: {
//                 type: 'Point',

//                 coordinates: [
//                   destinationLocation.longitude,
//                   destinationLocation.latitude,
//                 ],
//               },
//             }}>
//             <MapLibreGL.CircleLayer
//               id="circleLayer"
//               style={{
//                 circleRadius: 80,

//                 circleColor:
//                   'rgba(0,122,255,0.15)',

//                 circleStrokeWidth: 2,

//                 circleStrokeColor:
//                   'rgba(0,122,255,0.5)',
//               }}
//             />
//           </MapLibreGL.ShapeSource>
//         )}

//         {/* ROUTE */}
//         {sourceLocation &&
//           destinationLocation &&
//           routeCoordinates.length >
//             0 && (
//             <MapLibreGL.ShapeSource
//               id="routeSource"
//               shape={{
//                 type: 'Feature',
//                 properties: {},
//                 geometry: {
//                   type: 'LineString',
//                   coordinates:
//                     routeCoordinates,
//                 },
//               }}>
//               <MapLibreGL.LineLayer
//                 id="routeLayer"
//                 style={{
//                   lineColor: '#007AFF',
//                   lineWidth: 6,
//                   lineOpacity: 0.9,
//                   lineCap: 'round',
//                   lineJoin: 'round',
//                 }}
//               />
//             </MapLibreGL.ShapeSource>
//           )}

//         {/* SOURCE MARKER */}
//         {sourceLocation && (
//           <MapLibreGL.PointAnnotation
//             id="sourceMarker"
//             coordinate={[
//               sourceLocation.longitude,
//               sourceLocation.latitude,
//             ]}>
//             <View>
//               <Text
//                 style={{
//                   fontSize: 35,
//                 }}>
//                 🟢
//               </Text>
//             </View>
//           </MapLibreGL.PointAnnotation>
//         )}

//         {/* DESTINATION MARKER */}
//         {destinationLocation && (
//           <MapLibreGL.PointAnnotation
//             id="destinationMarker"
//             coordinate={[
//               destinationLocation.longitude,
//               destinationLocation.latitude,
//             ]}
//             draggable
//             onDragEnd={e => {
//               const coords =
//                 e.geometry.coordinates;

//               const lng = coords[0];

//               const lat = coords[1];

//               setDestinationLocation({
//                 latitude: lat,
//                 longitude: lng,
//               });

//               if (sourceLocation) {
//                 getRoute(
//                   sourceLocation.longitude,
//                   sourceLocation.latitude,
//                   lng,
//                   lat,
//                 );
//               }
//             }}>
//             <View>
//               <Text
//                 style={{
//                   fontSize: 40,
//                 }}>
//                 📍
//               </Text>
//             </View>
//           </MapLibreGL.PointAnnotation>
//         )}
//       </MapLibreGL.MapView>

//       {/* SATELLITE BUTTON */}
//       <TouchableOpacity
//         style={styles.satelliteButton}
//         onPress={() =>
//           setIsSatellite(
//             !isSatellite,
//           )
//         }>
//         <Text
//           style={styles.satelliteText}>
//           {isSatellite
//             ? '🗺️'
//             : '🛰️'}
//         </Text>
//       </TouchableOpacity>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={() => {
//           if (currentLocation) {
//             cameraRef.current?.setCamera({
//               centerCoordinate: [
//                 currentLocation.longitude,
//                 currentLocation.latitude,
//               ],

//               zoomLevel: 15,

//               animationDuration: 1000,
//             });
//           }
//         }}>
//         <Text style={styles.gpsText}>
//           ◎
//         </Text>
//       </TouchableOpacity>

//       {/* COMPASS BUTTON */}
//       <TouchableOpacity
//         style={styles.compassButton}>
//         <Text
//           style={styles.compassText}>
//           🧭
//         </Text>
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View style={styles.bottomCard}>
//         <Text style={styles.title}>
//           Route Details
//         </Text>

//         <Text style={styles.text}>
//           Distance:{' '}
//           {distance.toFixed(2)} km
//         </Text>

//         <Text style={styles.text}>
//           Duration:{' '}
//           {duration.toFixed(0)} min
//         </Text>

//         <Text
//           style={styles.currentAddress}>
//           Current Address:
//           {'\n'}
//           {currentAddress}
//         </Text>
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     flex: 1,
//   },

//   searchContainer: {
//     position: 'absolute',
//     top: 55,
//     left: 15,
//     right: 15,
//     zIndex: 999,
//   },

//   searchInputContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#fff',
//     borderRadius: 30,
//     height: 55,
//     paddingHorizontal: 15,
//     elevation: 8,
//   },

//   icon: {
//     fontSize: 22,
//     marginRight: 10,
//   },

//   searchInput: {
//     flex: 1,
//     fontSize: 16,
//     color: '#000',
//   },

//   resultList: {
//     backgroundColor: '#fff',
//     marginTop: 8,
//     borderRadius: 20,
//     maxHeight: 250,
//     elevation: 8,
//   },

//   resultItem: {
//     padding: 15,
//     borderBottomWidth: 1,
//     borderBottomColor: '#eee',
//   },

//   resultText: {
//     color: '#000',
//     fontSize: 14,
//   },

//   satelliteButton: {
//     position: 'absolute',
//     right: 20,
//     bottom: 320,

//     width: 58,
//     height: 58,

//     borderRadius: 29,

//     backgroundColor: '#fff',

//     justifyContent: 'center',
//     alignItems: 'center',

//     elevation: 8,
//   },

//   satelliteText: {
//     fontSize: 24,
//   },

//   gpsButton: {
//     position: 'absolute',
//     right: 20,
//     bottom: 250,

//     width: 58,
//     height: 58,

//     borderRadius: 29,

//     backgroundColor: '#fff',

//     justifyContent: 'center',
//     alignItems: 'center',

//     elevation: 8,
//   },

//   gpsText: {
//     fontSize: 28,
//     color: '#007AFF',
//   },

//   compassButton: {
//     position: 'absolute',
//     right: 20,
//     bottom: 180,

//     width: 58,
//     height: 58,

//     borderRadius: 29,

//     backgroundColor: '#fff',

//     justifyContent: 'center',
//     alignItems: 'center',

//     elevation: 8,
//   },

//   compassText: {
//     fontSize: 24,
//   },

//   bottomCard: {
//     position: 'absolute',
//     bottom: 20,
//     left: 15,
//     right: 15,

//     backgroundColor: '#fff',

//     borderRadius: 25,

//     padding: 20,

//     elevation: 10,
//   },

//   title: {
//     fontSize: 20,
//     fontWeight: '700',
//     color: '#000',
//     marginBottom: 10,
//   },

//   text: {
//     fontSize: 16,
//     color: '#333',
//     marginBottom: 6,
//   },

//   currentAddress: {
//     marginTop: 10,
//     color: '#666',
//     fontSize: 13,
//     lineHeight: 20,
//   },
// });

//working in progress9

// import React, {useEffect, useRef, useState} from 'react';

// import {
//   View,
//   StyleSheet,
//   Text,
//   PermissionsAndroid,
//   Platform,
//   TouchableOpacity,
//   TextInput,
//   FlatList,
//   ActivityIndicator,
//   StatusBar,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// export default function MapScreen() {
//   const cameraRef = useRef<any>(null);

//   const searchTimeout = useRef<any>(null);

//   // SATELLITE
//   const [isSatellite, setIsSatellite] =
//     useState(false);

//   // SEARCH
//   const [sourceText, setSourceText] =
//     useState('');

//   const [
//     destinationText,
//     setDestinationText,
//   ] = useState('');

//   const [activeInput, setActiveInput] =
//     useState('destination');

//   const [searchResults, setSearchResults] =
//     useState<any[]>([]);

//   const [isSearching, setIsSearching] =
//     useState(false);

//   // CURRENT LOCATION
//   const [currentLocation, setCurrentLocation] =
//     useState({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   // CURRENT ADDRESS
//   const [currentAddress, setCurrentAddress] =
//     useState('');

//   // SOURCE LOCATION
//   const [sourceLocation, setSourceLocation] =
//     useState({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   // DESTINATION LOCATION
//   const [
//     destinationLocation,
//     setDestinationLocation,
//   ] = useState({
//     latitude: 22.5726,
//     longitude: 88.3639,
//   });

//   // ROUTE
//   const [routeCoordinates, setRouteCoordinates] =
//     useState<any[]>([]);

//   const [distance, setDistance] =
//     useState(0);

//   const [duration, setDuration] =
//     useState(0);

//   useEffect(() => {
//     requestPermission();
//   }, []);

//   // LOCATION PERMISSION
//   const requestPermission = async () => {
//     try {
//       if (Platform.OS === 'android') {
//         const granted =
//           await PermissionsAndroid.request(
//             PermissionsAndroid.PERMISSIONS
//               .ACCESS_FINE_LOCATION,
//           );

//         if (
//           granted ===
//           PermissionsAndroid.RESULTS.GRANTED
//         ) {
//           getCurrentLocation();
//         }
//       } else {
//         getCurrentLocation();
//       }
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   // GET CURRENT LOCATION
//   const getCurrentLocation = () => {
//     Geolocation.getCurrentPosition(
//       position => {
//         const lat =
//           position.coords.latitude;

//         const lng =
//           position.coords.longitude;

//         const current = {
//           latitude: lat,
//           longitude: lng,
//         };

//         setCurrentLocation(current);

//         setSourceLocation(current);

//         setSourceText(
//           'Current Location',
//         );

//         getAddress(
//           lat,
//           lng,
//           true,
//         );
//       },

//       error => {
//         console.log(error);
//       },

//       {
//         enableHighAccuracy: true,
//         timeout: 15000,
//         maximumAge: 10000,
//       },
//     );
//   };

//   // GET ADDRESS
//   const getAddress = async (
//     lat: number,
//     lng: number,
//     isCurrent = false,
//   ) => {
//     try {
//       const response = await axios.get(
//         'https://nominatim.openstreetmap.org/reverse',
//         {
//           params: {
//             format: 'json',
//             lat,
//             lon: lng,
//           },

//           headers: {
//             'User-Agent':
//               'ReactNativeApp',
//           },
//         },
//       );

//       const address =
//         response.data.display_name;

//       if (isCurrent) {
//         setCurrentAddress(address);
//       }
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   // SEARCH LOCATION
//   const searchLocation = async (
//     text: string,
//     type: string,
//   ) => {
//     if (type === 'source') {
//       setSourceText(text);
//     } else {
//       setDestinationText(text);
//     }

//     setActiveInput(type);

//     if (searchTimeout.current) {
//       clearTimeout(
//         searchTimeout.current,
//       );
//     }

//     if (text.trim().length < 3) {
//       setSearchResults([]);
//       return;
//     }

//     searchTimeout.current =
//       setTimeout(async () => {
//         try {
//           setIsSearching(true);

//           const response =
//             await axios.get(
//               'https://nominatim.openstreetmap.org/search',
//               {
//                 params: {
//                   q: text,
//                   format: 'json',
//                   addressdetails: 1,
//                   limit: 10,
//                 },

//                 headers: {
//                   'User-Agent':
//                     'ReactNativeApp',
//                 },
//               },
//             );

//           setSearchResults(
//             response.data,
//           );
//         } catch (error) {
//           console.log(error);
//         } finally {
//           setIsSearching(false);
//         }
//       }, 700);
//   };

//   // GET ROUTE
//   const getRoute = async (
//     startLng: number,
//     startLat: number,
//     endLng: number,
//     endLat: number,
//   ) => {
//     try {
//       const response = await axios.get(
//         `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`,
//       );

//       const route =
//         response.data.routes[0];

//       setRouteCoordinates(
//         route.geometry.coordinates,
//       );

//       setDistance(
//         route.distance / 1000,
//       );

//       setDuration(
//         route.duration / 60,
//       );
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   // SELECT LOCATION
//   const selectLocation = (
//     item: any,
//   ) => {
//     const lat = parseFloat(item.lat);

//     const lng = parseFloat(item.lon);

//     if (activeInput === 'source') {
//       setSourceLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setSourceText(
//         item.display_name,
//       );

//       getRoute(
//         lng,
//         lat,
//         destinationLocation.longitude,
//         destinationLocation.latitude,
//       );
//     } else {
//       setDestinationLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setDestinationText(
//         item.display_name,
//       );

//       getRoute(
//         sourceLocation.longitude,
//         sourceLocation.latitude,
//         lng,
//         lat,
//       );
//     }

//     cameraRef.current?.setCamera({
//       centerCoordinate: [lng, lat],
//       zoomLevel: 13,
//       animationDuration: 1200,
//     });

//     setSearchResults([]);
//   };

//   return (
//     <View style={styles.container}>
//       <StatusBar
//         translucent
//         backgroundColor="transparent"
//         barStyle="dark-content"
//       />

//       {/* SEARCH */}
//       <View style={styles.searchContainer}>
//         {/* SOURCE */}
//         <View
//           style={
//             styles.searchInputContainer
//           }>
//           <Text style={styles.icon}>
//             🟢
//           </Text>

//           <TextInput
//             placeholder="Source location"
//             placeholderTextColor="#666"
//             value={sourceText}
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'source',
//               )
//             }
//             style={styles.searchInput}
//           />
//         </View>

//         {/* DESTINATION */}
//         <View
//           style={[
//             styles.searchInputContainer,
//             {
//               marginTop: 10,
//             },
//           ]}>
//           <Text style={styles.icon}>
//             📍
//           </Text>

//           <TextInput
//             placeholder="Destination location"
//             placeholderTextColor="#666"
//             value={destinationText}
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'destination',
//               )
//             }
//             style={styles.searchInput}
//           />

//           {/* LOADING */}
//           {isSearching && (
//             <ActivityIndicator
//               size="small"
//               color="#007AFF"
//             />
//           )}

//           {/* CLEAR */}
//           {destinationText.length >
//             0 && (
//             <TouchableOpacity
//               onPress={() =>
//                 setDestinationText(
//                   '',
//                 )
//               }>
//               <Text
//                 style={{
//                   fontSize: 18,
//                 }}>
//                 ✖
//               </Text>
//             </TouchableOpacity>
//           )}
//         </View>

//         {/* SEARCH RESULTS */}
//         {searchResults.length >
//           0 && (
//           <FlatList
//             data={searchResults}
//             keyExtractor={(
//               item,
//               index,
//             ) => index.toString()}
//             style={styles.resultList}
//             keyboardShouldPersistTaps="handled"
//             renderItem={({item}) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectLocation(
//                     item,
//                   )
//                 }>
//                 <Text
//                   style={
//                     styles.resultText
//                   }>
//                   {item.display_name}
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         )}
//       </View>

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle={
//           isSatellite
//             ? {
//                 version: 8,

//                 sources: {
//                   satellite: {
//                     type: 'raster',

//                     tiles: [
//                       'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
//                     ],

//                     tileSize: 256,
//                   },
//                 },

//                 layers: [
//                   {
//                     id: 'satellite',
//                     type: 'raster',
//                     source: 'satellite',
//                   },
//                 ],
//               }
//             : 'https://tiles.openfreemap.org/styles/liberty'
//         }
//         logoEnabled={false}
//         compassEnabled={true}>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={13}
//           centerCoordinate={[
//             sourceLocation.longitude,
//             sourceLocation.latitude,
//           ]}
//         />

//         {/* LIVE AREA CIRCLE */}
//         <MapLibreGL.ShapeSource
//           id="circleSource"
//           shape={{
//             type: 'Feature',

//             properties: {},

//             geometry: {
//               type: 'Point',

//               coordinates: [
//                 destinationLocation.longitude,
//                 destinationLocation.latitude,
//               ],
//             },
//           }}>
//           <MapLibreGL.CircleLayer
//             id="circleLayer"
//             style={{
//               circleRadius: 80,

//               circleColor:
//                 'rgba(0,122,255,0.15)',

//               circleStrokeWidth: 2,

//               circleStrokeColor:
//                 'rgba(0,122,255,0.5)',
//             }}
//           />
//         </MapLibreGL.ShapeSource>

//         {/* ROUTE */}
//         {routeCoordinates.length >
//           0 && (
//           <MapLibreGL.ShapeSource
//             id="routeSource"
//             shape={{
//               type: 'Feature',
//               properties: {},
//               geometry: {
//                 type: 'LineString',
//                 coordinates:
//                   routeCoordinates,
//               },
//             }}>
//             <MapLibreGL.LineLayer
//               id="routeLayer"
//               style={{
//                 lineColor: '#007AFF',
//                 lineWidth: 6,
//                 lineOpacity: 0.9,
//                 lineCap: 'round',
//                 lineJoin: 'round',
//               }}
//             />
//           </MapLibreGL.ShapeSource>
//         )}

//         {/* SOURCE MARKER */}
//         <MapLibreGL.PointAnnotation
//           id="sourceMarker"
//           coordinate={[
//             sourceLocation.longitude,
//             sourceLocation.latitude,
//           ]}>
//           <View>
//             <Text
//               style={{
//                 fontSize: 35,
//               }}>
//               🟢
//             </Text>
//           </View>
//         </MapLibreGL.PointAnnotation>

//         {/* DESTINATION MARKER */}
//         <MapLibreGL.PointAnnotation
//           id="destinationMarker"
//           coordinate={[
//             destinationLocation.longitude,
//             destinationLocation.latitude,
//           ]}
//           draggable
//           onDragEnd={e => {
//             const coords =
//               e.geometry.coordinates;

//             const lng = coords[0];

//             const lat = coords[1];

//             setDestinationLocation({
//               latitude: lat,
//               longitude: lng,
//             });

//             getRoute(
//               sourceLocation.longitude,
//               sourceLocation.latitude,
//               lng,
//               lat,
//             );
//           }}>
//           <View>
//             <Text
//               style={{
//                 fontSize: 40,
//               }}>
//               📍
//             </Text>
//           </View>
//         </MapLibreGL.PointAnnotation>
//       </MapLibreGL.MapView>

//       {/* SATELLITE BUTTON */}
//       <TouchableOpacity
//         style={styles.satelliteButton}
//         onPress={() =>
//           setIsSatellite(
//             !isSatellite,
//           )
//         }>
//         <Text
//           style={styles.satelliteText}>
//           {isSatellite
//             ? '🗺️'
//             : '🛰️'}
//         </Text>
//       </TouchableOpacity>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={() => {
//           cameraRef.current?.setCamera({
//             centerCoordinate: [
//               currentLocation.longitude,
//               currentLocation.latitude,
//             ],

//             zoomLevel: 15,

//             animationDuration: 1000,
//           });
//         }}>
//         <Text style={styles.gpsText}>
//           ◎
//         </Text>
//       </TouchableOpacity>

//       {/* COMPASS BUTTON */}
//       <TouchableOpacity
//         style={styles.compassButton}>
//         <Text
//           style={styles.compassText}>
//           🧭
//         </Text>
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View style={styles.bottomCard}>
//         <Text style={styles.title}>
//           Route Details
//         </Text>

//         <Text style={styles.text}>
//           Distance:{' '}
//           {distance.toFixed(2)} km
//         </Text>

//         <Text style={styles.text}>
//           Duration:{' '}
//           {duration.toFixed(0)} min
//         </Text>

//         <Text
//           style={styles.currentAddress}>
//           Current:
//           {currentAddress}
//         </Text>
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     flex: 1,
//   },

//   searchContainer: {
//     position: 'absolute',
//     top: 55,
//     left: 15,
//     right: 15,
//     zIndex: 999,
//   },

//   searchInputContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#fff',
//     borderRadius: 30,
//     height: 55,
//     paddingHorizontal: 15,
//     elevation: 8,
//   },

//   icon: {
//     fontSize: 22,
//     marginRight: 10,
//   },

//   searchInput: {
//     flex: 1,
//     fontSize: 16,
//     color: '#000',
//   },

//   resultList: {
//     backgroundColor: '#fff',
//     marginTop: 8,
//     borderRadius: 20,
//     maxHeight: 250,
//     elevation: 8,
//   },

//   resultItem: {
//     padding: 15,
//     borderBottomWidth: 1,
//     borderBottomColor: '#eee',
//   },

//   resultText: {
//     color: '#000',
//     fontSize: 14,
//   },

//   satelliteButton: {
//     position: 'absolute',
//     right: 20,
//     bottom: 320,

//     width: 58,
//     height: 58,

//     borderRadius: 29,

//     backgroundColor: '#fff',

//     justifyContent: 'center',
//     alignItems: 'center',

//     elevation: 8,
//   },

//   satelliteText: {
//     fontSize: 24,
//   },

//   gpsButton: {
//     position: 'absolute',
//     right: 20,
//     bottom: 250,

//     width: 58,
//     height: 58,

//     borderRadius: 29,

//     backgroundColor: '#fff',

//     justifyContent: 'center',
//     alignItems: 'center',

//     elevation: 8,
//   },

//   gpsText: {
//     fontSize: 28,
//     color: '#007AFF',
//   },

//   compassButton: {
//     position: 'absolute',
//     right: 20,
//     bottom: 180,

//     width: 58,
//     height: 58,

//     borderRadius: 29,

//     backgroundColor: '#fff',

//     justifyContent: 'center',
//     alignItems: 'center',

//     elevation: 8,
//   },

//   compassText: {
//     fontSize: 24,
//   },

//   bottomCard: {
//     position: 'absolute',
//     bottom: 20,
//     left: 15,
//     right: 15,

//     backgroundColor: '#fff',

//     borderRadius: 25,

//     padding: 20,

//     elevation: 10,
//   },

//   title: {
//     fontSize: 20,
//     fontWeight: '700',
//     color: '#000',
//     marginBottom: 10,
//   },

//   text: {
//     fontSize: 16,
//     color: '#333',
//     marginBottom: 6,
//   },

//   currentAddress: {
//     marginTop: 10,
//     color: '#666',
//     fontSize: 13,
//   },
// });

//working in progress8

// // ===============================
// // TWO LOCATION SEARCH + ROUTE MAP
// // ===============================

// import React, {useEffect, useRef, useState} from 'react';

// import {
//   View,
//   StyleSheet,
//   Text,
//   PermissionsAndroid,
//   Platform,
//   TouchableOpacity,
//   TextInput,
//   FlatList,
//   ActivityIndicator,
//   StatusBar,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// export default function MapScreen() {
//   const cameraRef = useRef<any>(null);

//   const searchTimeout = useRef<any>(null);

//   // SATELLITE
//   const [isSatellite, setIsSatellite] =
//     useState(false);

//   // SEARCH STATES
//   const [sourceText, setSourceText] =
//     useState('');

//   const [
//     destinationText,
//     setDestinationText,
//   ] = useState('');

//   const [activeInput, setActiveInput] =
//     useState('destination');

//   const [searchResults, setSearchResults] =
//     useState<any[]>([]);

//   const [isSearching, setIsSearching] =
//     useState(false);

//   // CURRENT LOCATION
//   const [currentLocation, setCurrentLocation] =
//     useState({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   // SOURCE LOCATION
//   const [sourceLocation, setSourceLocation] =
//     useState({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   // DESTINATION LOCATION
//   const [
//     destinationLocation,
//     setDestinationLocation,
//   ] = useState({
//     latitude: 22.5726,
//     longitude: 88.3639,
//   });

//   // ROUTE
//   const [routeCoordinates, setRouteCoordinates] =
//     useState<any[]>([]);

//   const [distance, setDistance] =
//     useState(0);

//   const [duration, setDuration] =
//     useState(0);

//   useEffect(() => {
//     requestPermission();
//   }, []);

//   // LOCATION PERMISSION
//   const requestPermission = async () => {
//     try {
//       if (Platform.OS === 'android') {
//         const granted =
//           await PermissionsAndroid.request(
//             PermissionsAndroid.PERMISSIONS
//               .ACCESS_FINE_LOCATION,
//           );

//         if (
//           granted ===
//           PermissionsAndroid.RESULTS.GRANTED
//         ) {
//           getCurrentLocation();
//         }
//       } else {
//         getCurrentLocation();
//       }
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   // GET CURRENT LOCATION
//   const getCurrentLocation = () => {
//     Geolocation.getCurrentPosition(
//       position => {
//         const lat =
//           position.coords.latitude;

//         const lng =
//           position.coords.longitude;

//         const current = {
//           latitude: lat,
//           longitude: lng,
//         };

//         setCurrentLocation(current);

//         setSourceLocation(current);

//         setSourceText(
//           'Current Location',
//         );
//       },

//       error => {
//         console.log(error);
//       },

//       {
//         enableHighAccuracy: true,
//         timeout: 15000,
//         maximumAge: 10000,
//       },
//     );
//   };

//   // SEARCH LOCATION
//   const searchLocation = async (
//     text: string,
//     type: string,
//   ) => {
//     if (type === 'source') {
//       setSourceText(text);
//     } else {
//       setDestinationText(text);
//     }

//     setActiveInput(type);

//     if (searchTimeout.current) {
//       clearTimeout(
//         searchTimeout.current,
//       );
//     }

//     if (text.trim().length < 3) {
//       setSearchResults([]);
//       return;
//     }

//     searchTimeout.current =
//       setTimeout(async () => {
//         try {
//           setIsSearching(true);

//           const response =
//             await axios.get(
//               'https://nominatim.openstreetmap.org/search',
//               {
//                 params: {
//                   q: text,
//                   format: 'json',
//                   addressdetails: 1,
//                   limit: 10,
//                 },

//                 headers: {
//                   'User-Agent':
//                     'ReactNativeApp',
//                 },
//               },
//             );

//           setSearchResults(
//             response.data,
//           );
//         } catch (error) {
//           console.log(error);
//         } finally {
//           setIsSearching(false);
//         }
//       }, 700);
//   };

//   // GET ROUTE
//   const getRoute = async (
//     startLng: number,
//     startLat: number,
//     endLng: number,
//     endLat: number,
//   ) => {
//     try {
//       const response = await axios.get(
//         `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`,
//       );

//       const route =
//         response.data.routes[0];

//       setRouteCoordinates(
//         route.geometry.coordinates,
//       );

//       setDistance(
//         route.distance / 1000,
//       );

//       setDuration(
//         route.duration / 60,
//       );
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   // SELECT LOCATION
//   const selectLocation = (
//     item: any,
//   ) => {
//     const lat = parseFloat(item.lat);

//     const lng = parseFloat(item.lon);

//     if (activeInput === 'source') {
//       setSourceLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setSourceText(
//         item.display_name,
//       );

//       getRoute(
//         lng,
//         lat,
//         destinationLocation.longitude,
//         destinationLocation.latitude,
//       );
//     } else {
//       setDestinationLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       setDestinationText(
//         item.display_name,
//       );

//       getRoute(
//         sourceLocation.longitude,
//         sourceLocation.latitude,
//         lng,
//         lat,
//       );
//     }

//     cameraRef.current?.setCamera({
//       centerCoordinate: [lng, lat],
//       zoomLevel: 13,
//       animationDuration: 1200,
//     });

//     setSearchResults([]);
//   };

//   return (
//     <View style={styles.container}>
//       <StatusBar
//         translucent
//         backgroundColor="transparent"
//         barStyle="dark-content"
//       />

//       {/* SEARCH BAR */}
//       <View style={styles.searchContainer}>
//         {/* SOURCE */}
//         <View
//           style={
//             styles.searchInputContainer
//           }>
//           <Text style={styles.icon}>
//             🟢
//           </Text>

//           <TextInput
//             placeholder="Source location"
//             placeholderTextColor="#666"
//             value={sourceText}
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'source',
//               )
//             }
//             style={styles.searchInput}
//           />
//         </View>

//         {/* DESTINATION */}
//         <View
//           style={[
//             styles.searchInputContainer,
//             {
//               marginTop: 10,
//             },
//           ]}>
//           <Text style={styles.icon}>
//             📍
//           </Text>

//           <TextInput
//             placeholder="Destination location"
//             placeholderTextColor="#666"
//             value={destinationText}
//             onChangeText={text =>
//               searchLocation(
//                 text,
//                 'destination',
//               )
//             }
//             style={styles.searchInput}
//           />

//           {isSearching && (
//             <ActivityIndicator
//               size="small"
//               color="#007AFF"
//             />
//           )}
//         </View>

//         {/* SEARCH RESULTS */}
//         {searchResults.length >
//           0 && (
//           <FlatList
//             data={searchResults}
//             keyExtractor={(
//               item,
//               index,
//             ) => index.toString()}
//             style={styles.resultList}
//             keyboardShouldPersistTaps="handled"
//             renderItem={({item}) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectLocation(
//                     item,
//                   )
//                 }>
//                 <Text
//                   style={
//                     styles.resultText
//                   }>
//                   {item.display_name}
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         )}
//       </View>

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle={
//           isSatellite
//             ? {
//                 version: 8,

//                 sources: {
//                   satellite: {
//                     type: 'raster',

//                     tiles: [
//                       'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
//                     ],

//                     tileSize: 256,
//                   },
//                 },

//                 layers: [
//                   {
//                     id: 'satellite',
//                     type: 'raster',
//                     source: 'satellite',
//                   },
//                 ],
//               }
//             : 'https://tiles.openfreemap.org/styles/liberty'
//         }
//         logoEnabled={false}
//         compassEnabled={false}>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={13}
//           centerCoordinate={[
//             sourceLocation.longitude,
//             sourceLocation.latitude,
//           ]}
//         />

//         {/* ROUTE */}
//         {routeCoordinates.length >
//           0 && (
//           <MapLibreGL.ShapeSource
//             id="routeSource"
//             shape={{
//               type: 'Feature',
//               properties: {},
//               geometry: {
//                 type: 'LineString',
//                 coordinates:
//                   routeCoordinates,
//               },
//             }}>
//             <MapLibreGL.LineLayer
//               id="routeLayer"
//               style={{
//                 lineColor: '#007AFF',
//                 lineWidth: 6,
//                 lineOpacity: 0.9,
//                 lineCap: 'round',
//                 lineJoin: 'round',
//               }}
//             />
//           </MapLibreGL.ShapeSource>
//         )}

//         {/* SOURCE MARKER */}
//         <MapLibreGL.PointAnnotation
//           id="sourceMarker"
//           coordinate={[
//             sourceLocation.longitude,
//             sourceLocation.latitude,
//           ]}>
//           <View>
//             <Text
//               style={{
//                 fontSize: 35,
//               }}>
//               🟢
//             </Text>
//           </View>
//         </MapLibreGL.PointAnnotation>

//         {/* DESTINATION MARKER */}
//         <MapLibreGL.PointAnnotation
//           id="destinationMarker"
//           coordinate={[
//             destinationLocation.longitude,
//             destinationLocation.latitude,
//           ]}>
//           <View>
//             <Text
//               style={{
//                 fontSize: 35,
//               }}>
//               📍
//             </Text>
//           </View>
//         </MapLibreGL.PointAnnotation>
//       </MapLibreGL.MapView>

//       {/* SATELLITE BUTTON */}
//       <TouchableOpacity
//         style={styles.satelliteButton}
//         onPress={() =>
//           setIsSatellite(
//             !isSatellite,
//           )
//         }>
//         <Text
//           style={styles.satelliteText}>
//           {isSatellite
//             ? '🗺️'
//             : '🛰️'}
//         </Text>
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View style={styles.bottomCard}>
//         <Text style={styles.title}>
//           Route Details
//         </Text>

//         <Text style={styles.text}>
//           Distance:{' '}
//           {distance.toFixed(2)} km
//         </Text>

//         <Text style={styles.text}>
//           Duration:{' '}
//           {duration.toFixed(0)} min
//         </Text>
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     flex: 1,
//   },

//   searchContainer: {
//     position: 'absolute',
//     top: 55,
//     left: 15,
//     right: 15,
//     zIndex: 999,
//   },

//   searchInputContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#fff',
//     borderRadius: 30,
//     height: 55,
//     paddingHorizontal: 15,
//     elevation: 8,
//   },

//   icon: {
//     fontSize: 22,
//     marginRight: 10,
//   },

//   searchInput: {
//     flex: 1,
//     fontSize: 16,
//     color: '#000',
//   },

//   resultList: {
//     backgroundColor: '#fff',
//     marginTop: 8,
//     borderRadius: 20,
//     maxHeight: 250,
//     elevation: 8,
//   },

//   resultItem: {
//     padding: 15,
//     borderBottomWidth: 1,
//     borderBottomColor: '#eee',
//   },

//   resultText: {
//     color: '#000',
//     fontSize: 14,
//   },

//   satelliteButton: {
//     position: 'absolute',
//     right: 20,
//     bottom: 180,
//     width: 60,
//     height: 60,
//     borderRadius: 30,
//     backgroundColor: '#fff',
//     justifyContent: 'center',
//     alignItems: 'center',
//     elevation: 8,
//   },

//   satelliteText: {
//     fontSize: 24,
//   },

//   bottomCard: {
//     position: 'absolute',
//     bottom: 20,
//     left: 15,
//     right: 15,
//     backgroundColor: '#fff',
//     borderRadius: 25,
//     padding: 20,
//     elevation: 10,
//   },

//   title: {
//     fontSize: 20,
//     fontWeight: '700',
//     color: '#000',
//     marginBottom: 10,
//   },

//   text: {
//     fontSize: 16,
//     color: '#333',
//     marginBottom: 6,
//   },
// });

//working in progress7

// import React, {useEffect, useRef, useState} from 'react';

// import {
//   View,
//   StyleSheet,
//   Text,
//   PermissionsAndroid,
//   Platform,
//   TouchableOpacity,
//   TextInput,
//   FlatList,
//   Image,
//   ActivityIndicator,
//   StatusBar,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// export default function MapScreen() {
//   const cameraRef = useRef<any>(null);

//   const searchTimeout = useRef<any>(null);

//   // CURRENT LOCATION
//   const [currentLocation, setCurrentLocation] =
//     useState({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   // SELECTED LOCATION
//   const [location, setLocation] = useState({
//     latitude: 22.5726,
//     longitude: 88.3639,
//   });

//   // ADDRESS
//   const [address, setAddress] = useState(
//     'Fetching address...',
//   );

//   // SEARCH
//   const [searchText, setSearchText] =
//     useState('');

//   const [searchResults, setSearchResults] =
//     useState<any[]>([]);

//   const [isSearching, setIsSearching] =
//     useState(false);

//   // ROUTE
//   const [routeCoordinates, setRouteCoordinates] =
//     useState<any[]>([]);

//   const [distance, setDistance] =
//     useState(0);

//   const [duration, setDuration] =
//     useState(0);

//   useEffect(() => {
//     requestPermission();
//   }, []);

//   // LOCATION PERMISSION
//   const requestPermission = async () => {
//     try {
//       if (Platform.OS === 'android') {
//         const granted =
//           await PermissionsAndroid.request(
//             PermissionsAndroid.PERMISSIONS
//               .ACCESS_FINE_LOCATION,
//           );

//         if (
//           granted ===
//           PermissionsAndroid.RESULTS.GRANTED
//         ) {
//           getCurrentLocation();
//         }
//       } else {
//         getCurrentLocation();
//       }
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   // GET CURRENT LOCATION
//   const getCurrentLocation = () => {
//     Geolocation.getCurrentPosition(
//       position => {
//         const lat =
//           position.coords.latitude;

//         const lng =
//           position.coords.longitude;

//         setCurrentLocation({
//           latitude: lat,
//           longitude: lng,
//         });

//         updateLocation(lat, lng);
//       },

//       error => {
//         console.log(error);
//       },

//       {
//         enableHighAccuracy: true,
//         timeout: 15000,
//         maximumAge: 10000,
//         forceRequestLocation: true,
//         showLocationDialog: true,
//       },
//     );
//   };

//   // UPDATE LOCATION
//   const updateLocation = async (
//     lat: number,
//     lng: number,
//   ) => {
//     setLocation({
//       latitude: lat,
//       longitude: lng,
//     });

//     // MOVE CAMERA
//     cameraRef.current?.setCamera({
//       centerCoordinate: [lng, lat],
//       zoomLevel: 16,
//       animationDuration: 1200,
//     });

//     // ADDRESS
//     getAddress(lat, lng);

//     // ROUTE
//     getRoute(
//       currentLocation.longitude,
//       currentLocation.latitude,
//       lng,
//       lat,
//     );
//   };

//   // REVERSE GEOCODING
//   const getAddress = async (
//     lat: number,
//     lng: number,
//   ) => {
//     try {
//       const response = await axios.get(
//         'https://nominatim.openstreetmap.org/reverse',
//         {
//           params: {
//             format: 'json',
//             lat,
//             lon: lng,
//           },

//           headers: {
//             'User-Agent':
//               'ReactNativeApp',
//           },
//         },
//       );

//       if (response.data) {
//         setAddress(
//           response.data.display_name,
//         );
//       }
//     } catch (error) {
//       console.log(error);

//       setAddress(
//         'Address not found',
//       );
//     }
//   };

//   // GET ROUTE
//   const getRoute = async (
//     startLng: number,
//     startLat: number,
//     endLng: number,
//     endLat: number,
//   ) => {
//     try {
//       const response = await axios.get(
//         `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`,
//       );

//       const route =
//         response.data.routes[0];

//       // ROUTE COORDINATES
//       setRouteCoordinates(
//         route.geometry.coordinates,
//       );

//       // DISTANCE
//       setDistance(
//         route.distance / 1000,
//       );

//       // DURATION
//       setDuration(
//         route.duration / 60,
//       );
//     } catch (error) {
//       console.log(
//         'Route Error:',
//         error,
//       );
//     }
//   };

//   // SEARCH LOCATION
//   const searchLocation = async (
//     text: string,
//   ) => {
//     setSearchText(text);

//     if (searchTimeout.current) {
//       clearTimeout(
//         searchTimeout.current,
//       );
//     }

//     if (text.trim().length < 3) {
//       setSearchResults([]);
//       return;
//     }

//     searchTimeout.current =
//       setTimeout(async () => {
//         try {
//           setIsSearching(true);

//           const response =
//             await axios.get(
//               'https://nominatim.openstreetmap.org/search',
//               {
//                 params: {
//                   q: text,
//                   format: 'json',
//                   addressdetails: 1,
//                   limit: 10,
//                 },

//                 headers: {
//                   'User-Agent':
//                     'ReactNativeApp',
//                 },
//               },
//             );

//           setSearchResults(
//             response.data,
//           );
//         } catch (error) {
//           console.log(error);
//         } finally {
//           setIsSearching(false);
//         }
//       }, 700);
//   };

//   // SELECT SEARCH LOCATION
//   const selectLocation = (
//     item: any,
//   ) => {
//     const lat = parseFloat(item.lat);

//     const lng = parseFloat(item.lon);

//     updateLocation(lat, lng);

//     setAddress(item.display_name);

//     setSearchText(
//       item.display_name,
//     );

//     setSearchResults([]);
//   };

//   // CLEAR SEARCH
//   const clearSearch = () => {
//     setSearchText('');

//     setSearchResults([]);
//   };

//   // MAP CLICK
//   const onMapPress = (e: any) => {
//     const coordinates =
//       e.geometry.coordinates;

//     const lng = coordinates[0];

//     const lat = coordinates[1];

//     updateLocation(lat, lng);

//     clearSearch();
//   };

//   // RETURN CURRENT LOCATION
//   const moveToCurrentLocation =
//     () => {
//       updateLocation(
//         currentLocation.latitude,
//         currentLocation.longitude,
//       );

//       clearSearch();
//     };

//   return (
//     <View style={styles.container}>
//       <StatusBar
//         backgroundColor="transparent"
//         translucent
//         barStyle="dark-content"
//       />

//       {/* SEARCH BAR */}
//       <View style={styles.searchContainer}>
//         <View
//           style={styles.searchInputContainer}>
//           {/* SEARCH ICON */}
//           <Text style={styles.searchIcon}>
//             ⌕
//           </Text>

//           {/* INPUT */}
//           <TextInput
//             placeholder="Search location"
//             placeholderTextColor="#666"
//             value={searchText}
//             onChangeText={
//               searchLocation
//             }
//             style={styles.searchInput}
//           />

//           {/* LOADING */}
//           {isSearching && (
//             <ActivityIndicator
//               size="small"
//               color="#007AFF"
//               style={{
//                 marginRight: 10,
//               }}
//             />
//           )}

//           {/* CLEAR */}
//           {searchText.length > 0 && (
//             <TouchableOpacity
//               onPress={clearSearch}
//               style={styles.clearButton}>
//               <Text
//                 style={styles.clearText}>
//                 ✕
//               </Text>
//             </TouchableOpacity>
//           )}
//         </View>

//         {/* SEARCH RESULTS */}
//         {searchResults.length >
//           0 && (
//           <FlatList
//             data={searchResults}
//             keyExtractor={(
//               item,
//               index,
//             ) => index.toString()}
//             style={styles.resultList}
//             keyboardShouldPersistTaps="handled"
//             renderItem={({item}) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectLocation(
//                     item,
//                   )
//                 }>
//                 <Text
//                   style={
//                     styles.resultText
//                   }>
//                   {item.display_name}
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         )}
//       </View>

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         logoEnabled={false}
//         compassEnabled={false}
//         rotateEnabled={true}
//         zoomEnabled={true}
//         scrollEnabled={true}
//         pitchEnabled={true}
//         onPress={onMapPress}>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={16}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         {/* LIVE LOCATION CIRCLE */}
//         <MapLibreGL.ShapeSource
//           id="circleSource"
//           shape={{
//             type: 'Feature',
//             properties: {},
//             geometry: {
//               type: 'Point',
//               coordinates: [
//                 location.longitude,
//                 location.latitude,
//               ],
//             },
//           }}>

//           <MapLibreGL.CircleLayer
//             id="circleLayer"
//             style={{
//               circleRadius: 80,
//               circleColor:
//                 'rgba(0,122,255,0.15)',
//               circleStrokeWidth: 2,
//               circleStrokeColor:
//                 'rgba(0,122,255,0.5)',
//             }}
//           />
//         </MapLibreGL.ShapeSource>

//         {/* REAL ROUTE POLYLINE */}
//         {routeCoordinates.length >
//           0 && (
//           <MapLibreGL.ShapeSource
//             id="routeSource"
//             shape={{
//               type: 'Feature',
//               properties: {},
//               geometry: {
//                 type: 'LineString',
//                 coordinates:
//                   routeCoordinates,
//               },
//             }}>
//             <MapLibreGL.LineLayer
//               id="routeLayer"
//               style={{
//                 lineColor: '#007AFF',
//                 lineWidth: 6,
//                 lineOpacity: 0.9,
//                 lineCap: 'round',
//                 lineJoin: 'round',
//               }}
//             />
//           </MapLibreGL.ShapeSource>
//         )}

//         {/* MARKER */}
//         <MapLibreGL.PointAnnotation
//           id="selectedLocation"
//           coordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//           draggable
//           onDragEnd={e => {
//             const coords =
//               e.geometry.coordinates;

//             const lng =
//               coords[0];

//             const lat =
//               coords[1];

//             updateLocation(
//               lat,
//               lng,
//             );

//             clearSearch();
//           }}>

//           <View
//             style={
//               styles.markerContainer
//             }>
//             {/* <Image
//               source={require('../assets/images/pin.png')}
//               style={
//                 styles.markerImage
//               }
//               resizeMode="contain"
//             /> */}
//           </View>
//         </MapLibreGL.PointAnnotation>
//       </MapLibreGL.MapView>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={
//           moveToCurrentLocation
//         }>
//         <Text style={styles.gpsIcon}>
//           ◎
//         </Text>
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View style={styles.bottomCard}>
//         <View
//           style={styles.dragLine}
//         />

//         <Text style={styles.title}>
//           Selected Location
//         </Text>

//         <Text style={styles.text}>
//           Latitude:{' '}
//           {location.latitude.toFixed(
//             6,
//           )}
//         </Text>

//         <Text style={styles.text}>
//           Longitude:{' '}
//           {location.longitude.toFixed(
//             6,
//           )}
//         </Text>

//         {/* DISTANCE */}
//         <Text
//           style={styles.distanceText}>
//           Distance:{' '}
//           {distance.toFixed(2)} km
//         </Text>

//         {/* DURATION */}
//         <Text
//           style={styles.distanceText}>
//           Duration:{' '}
//           {duration.toFixed(0)} min
//         </Text>

//         <Text style={styles.address}>
//           {address}
//         </Text>
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#fff',
//   },

//   map: {
//     flex: 1,
//   },

//   searchContainer: {
//     position: 'absolute',
//     top: 55,
//     left: 15,
//     right: 15,
//     zIndex: 999,
//   },

//   searchInputContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#fff',
//     borderRadius: 30,
//     height: 55,
//     paddingHorizontal: 10,

//     shadowColor: '#000',

//     shadowOffset: {
//       width: 0,
//       height: 3,
//     },

//     shadowOpacity: 0.15,

//     shadowRadius: 5,

//     elevation: 8,
//   },

//   searchIcon: {
//     fontSize: 22,
//     marginLeft: 10,
//     color: '#444',
//   },

//   searchInput: {
//     flex: 1,
//     height: 55,
//     paddingHorizontal: 12,
//     fontSize: 16,
//     color: '#000',
//   },

//   clearButton: {
//     width: 28,
//     height: 28,
//     borderRadius: 14,
//     backgroundColor: '#eee',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginRight: 5,
//   },

//   clearText: {
//     fontSize: 14,
//     color: '#000',
//   },

//   resultList: {
//     backgroundColor: '#fff',
//     marginTop: 8,
//     borderRadius: 20,
//     maxHeight: 250,

//     shadowColor: '#000',

//     shadowOffset: {
//       width: 0,
//       height: 3,
//     },

//     shadowOpacity: 0.1,

//     shadowRadius: 5,

//     elevation: 8,
//   },

//   resultItem: {
//     padding: 15,
//     borderBottomWidth: 1,
//     borderBottomColor: '#f1f1f1',
//   },

//   resultText: {
//     color: '#000',
//     fontSize: 14,
//   },

//   markerContainer: {
//     alignItems: 'center',
//     justifyContent: 'center',
//   },

//   markerImage: {
//     width: 55,
//     height: 55,
//   },

//   gpsButton: {
//     position: 'absolute',
//     right: 20,
//     bottom: 250,

//     backgroundColor: '#fff',

//     width: 58,
//     height: 58,

//     borderRadius: 29,

//     alignItems: 'center',
//     justifyContent: 'center',

//     shadowColor: '#000',

//     shadowOffset: {
//       width: 0,
//       height: 3,
//     },

//     shadowOpacity: 0.2,

//     shadowRadius: 5,

//     elevation: 8,
//   },

//   gpsIcon: {
//     fontSize: 28,
//     color: '#007AFF',
//   },

//   bottomCard: {
//     position: 'absolute',
//     bottom: 20,
//     left: 15,
//     right: 15,

//     backgroundColor: '#fff',

//     borderRadius: 25,

//     padding: 18,

//     shadowColor: '#000',

//     shadowOffset: {
//       width: 0,
//       height: 4,
//     },

//     shadowOpacity: 0.1,

//     shadowRadius: 8,

//     elevation: 10,
//   },

//   dragLine: {
//     width: 45,
//     height: 5,

//     borderRadius: 5,

//     backgroundColor: '#ddd',

//     alignSelf: 'center',

//     marginBottom: 15,
//   },

//   title: {
//     fontSize: 20,
//     fontWeight: '700',
//     color: '#000',
//     marginBottom: 10,
//   },

//   text: {
//     fontSize: 15,
//     color: '#333',
//     marginBottom: 5,
//   },

//   distanceText: {
//     fontSize: 15,
//     color: '#007AFF',
//     marginTop: 5,
//     fontWeight: '600',
//   },

//   address: {
//     marginTop: 10,
//     fontSize: 14,
//     color: '#555',
//     lineHeight: 22,
//   },
// });

//working in progress6

// import React, {useEffect, useRef, useState} from 'react';

// import {
//   View,
//   StyleSheet,
//   Text,
//   PermissionsAndroid,
//   Platform,
//   TouchableOpacity,
//   TextInput,
//   FlatList,
//   Image,
//   ActivityIndicator,
//   StatusBar,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// export default function MapScreen() {
//   const cameraRef = useRef<any>(null);

//   const searchTimeout = useRef<any>(null);

//   // CURRENT LIVE LOCATION
//   const [currentLocation, setCurrentLocation] =
//     useState({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   // SELECTED LOCATION
//   const [location, setLocation] = useState({
//     latitude: 22.5726,
//     longitude: 88.3639,
//   });

//   // ADDRESS
//   const [address, setAddress] = useState(
//     'Fetching address...',
//   );

//   // SEARCH
//   const [searchText, setSearchText] =
//     useState('');

//   const [searchResults, setSearchResults] =
//     useState<any[]>([]);

//   const [isSearching, setIsSearching] =
//     useState(false);

//   useEffect(() => {
//     requestPermission();
//   }, []);

//   // LOCATION PERMISSION
//   const requestPermission = async () => {
//     try {
//       if (Platform.OS === 'android') {
//         const granted =
//           await PermissionsAndroid.request(
//             PermissionsAndroid.PERMISSIONS
//               .ACCESS_FINE_LOCATION,
//           );

//         if (
//           granted ===
//           PermissionsAndroid.RESULTS.GRANTED
//         ) {
//           getCurrentLocation();
//         }
//       } else {
//         getCurrentLocation();
//       }
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   // GET CURRENT LOCATION
//   const getCurrentLocation = () => {
//     Geolocation.getCurrentPosition(
//       position => {
//         const lat =
//           position.coords.latitude;

//         const lng =
//           position.coords.longitude;

//         setCurrentLocation({
//           latitude: lat,
//           longitude: lng,
//         });

//         updateLocation(lat, lng);
//       },

//       error => {
//         console.log(error);
//       },

//       {
//         enableHighAccuracy: true,
//         timeout: 15000,
//         maximumAge: 10000,
//         forceRequestLocation: true,
//         showLocationDialog: true,
//       },
//     );
//   };

//   // UPDATE LOCATION
//   const updateLocation = async (
//     lat: number,
//     lng: number,
//   ) => {
//     setLocation({
//       latitude: lat,
//       longitude: lng,
//     });

//     cameraRef.current?.setCamera({
//       centerCoordinate: [lng, lat],
//       zoomLevel: 16,
//       animationDuration: 1200,
//     });

//     getAddress(lat, lng);
//   };

//   // REVERSE GEOCODING
//   const getAddress = async (
//     lat: number,
//     lng: number,
//   ) => {
//     try {
//       const response = await axios.get(
//         'https://nominatim.openstreetmap.org/reverse',
//         {
//           params: {
//             format: 'json',
//             lat,
//             lon: lng,
//           },

//           headers: {
//             'User-Agent':
//               'ReactNativeApp',
//           },
//         },
//       );

//       if (response.data) {
//         setAddress(
//           response.data.display_name,
//         );
//       }
//     } catch (error) {
//       console.log(error);

//       setAddress(
//         'Address not found',
//       );
//     }
//   };

//   // SEARCH LOCATION
//   const searchLocation = async (
//     text: string,
//   ) => {
//     setSearchText(text);

//     if (searchTimeout.current) {
//       clearTimeout(
//         searchTimeout.current,
//       );
//     }

//     if (text.trim().length < 3) {
//       setSearchResults([]);
//       return;
//     }

//     searchTimeout.current =
//       setTimeout(async () => {
//         try {
//           setIsSearching(true);

//           const response =
//             await axios.get(
//               'https://nominatim.openstreetmap.org/search',
//               {
//                 params: {
//                   q: text,
//                   format: 'json',
//                   addressdetails: 1,
//                   limit: 10,
//                 },

//                 headers: {
//                   'User-Agent':
//                     'ReactNativeApp',
//                 },
//               },
//             );

//           setSearchResults(
//             response.data,
//           );
//         } catch (error) {
//           console.log(error);
//         } finally {
//           setIsSearching(false);
//         }
//       }, 700);
//   };

//   // SELECT LOCATION
//   const selectLocation = (
//     item: any,
//   ) => {
//     const lat = parseFloat(item.lat);

//     const lng = parseFloat(item.lon);

//     setLocation({
//       latitude: lat,
//       longitude: lng,
//     });

//     cameraRef.current?.setCamera({
//       centerCoordinate: [lng, lat],
//       zoomLevel: 16,
//       animationDuration: 1200,
//     });

//     setAddress(item.display_name);

//     setSearchText(
//       item.display_name,
//     );

//     setSearchResults([]);
//   };

//   // CLEAR SEARCH
//   const clearSearch = () => {
//     setSearchText('');

//     setSearchResults([]);
//   };

//   // MAP CLICK
//   const onMapPress = (e: any) => {
//     const coordinates =
//       e.geometry.coordinates;

//     const lng = coordinates[0];

//     const lat = coordinates[1];

//     updateLocation(lat, lng);

//     clearSearch();
//   };

//   // CURRENT LOCATION BUTTON
//   const moveToCurrentLocation =
//     () => {
//       updateLocation(
//         currentLocation.latitude,
//         currentLocation.longitude,
//       );

//       clearSearch();
//     };

//   return (
//     <View style={styles.container}>
//       <StatusBar
//         backgroundColor="transparent"
//         translucent
//         barStyle="dark-content"
//       />

//       {/* SEARCH BAR */}
//       <View style={styles.searchContainer}>
//         <View
//           style={styles.searchInputContainer}>
//           {/* SEARCH ICON */}
//           <Text style={styles.searchIcon}>
//             ⌕
//           </Text>

//           {/* INPUT */}
//           <TextInput
//             placeholder="Search location"
//             placeholderTextColor="#666"
//             value={searchText}
//             onChangeText={
//               searchLocation
//             }
//             style={styles.searchInput}
//           />

//           {/* LOADING */}
//           {isSearching && (
//             <ActivityIndicator
//               size="small"
//               color="#007AFF"
//               style={{
//                 marginRight: 10,
//               }}
//             />
//           )}

//           {/* CLEAR */}
//           {searchText.length > 0 && (
//             <TouchableOpacity
//               onPress={clearSearch}
//               style={styles.clearButton}>
//               <Text
//                 style={styles.clearText}>
//                 ✕
//               </Text>
//             </TouchableOpacity>
//           )}
//         </View>

//         {/* SEARCH RESULTS */}
//         {searchResults.length >
//           0 && (
//           <FlatList
//             data={searchResults}
//             keyExtractor={(
//               item,
//               index,
//             ) => index.toString()}
//             style={styles.resultList}
//             keyboardShouldPersistTaps="handled"
//             renderItem={({item}) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectLocation(
//                     item,
//                   )
//                 }>
//                 <Text
//                   style={
//                     styles.resultText
//                   }>
//                   {item.display_name}
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         )}
//       </View>

//       {/* MAP */}

//       <MapLibreGL.MapView
//   style={styles.map}
//   mapStyle="https://tiles.openfreemap.org/styles/liberty"
//   logoEnabled={false}
//   compassEnabled={false}
//   rotateEnabled={true}
//   zoomEnabled={true}
//   scrollEnabled={true}
//   pitchEnabled={true}
//   onPress={onMapPress}
// >
//       {/* <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         logoEnabled={false}
//         compassEnabled={false}
//         scaleBarEnabled={false}
//         onPress={onMapPress}> */}

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={16}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         {/* LIVE LOCATION CIRCLE */}
//         <MapLibreGL.ShapeSource
//           id="circleSource"
//           shape={{
//             type: 'Feature',
//             properties: {},
//             geometry: {
//               type: 'Point',
//               coordinates: [
//                 location.longitude,
//                 location.latitude,
//               ],
//             },
//           }}>

//           <MapLibreGL.CircleLayer
//             id="circleLayer"
//             style={{
//               circleRadius: 80,
//               circleColor:
//                 'rgba(0,122,255,0.15)',
//               circleStrokeWidth: 2,
//               circleStrokeColor:
//                 'rgba(0,122,255,0.5)',
//             }}
//           />
//         </MapLibreGL.ShapeSource>

//         {/* LIVE POLYLINE */}
//         <MapLibreGL.ShapeSource
//           id="lineSource"
//           shape={{
//             type: 'Feature',
//             properties: {},
//             geometry: {
//               type: 'LineString',

//               coordinates: [
//                 [
//                   currentLocation.longitude,
//                   currentLocation.latitude,
//                 ],

//                 [
//                   location.longitude,
//                   location.latitude,
//                 ],
//               ],
//             },
//           }}>

//           <MapLibreGL.LineLayer
//             id="lineLayer"
//             style={{
//               lineColor: '#007AFF',
//               lineWidth: 5,
//               lineOpacity: 0.7,
//             }}
//           />
//         </MapLibreGL.ShapeSource>

//         {/* MARKER */}
//         <MapLibreGL.PointAnnotation
//           id="selectedLocation"
//           coordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//           draggable
//           onDragEnd={e => {
//             const coords =
//               e.geometry.coordinates;

//             const lng =
//               coords[0];

//             const lat =
//               coords[1];

//             updateLocation(
//               lat,
//               lng,
//             );

//             clearSearch();
//           }}>

//           <View
//             style={
//               styles.markerContainer
//             }>
//             {/* <Image
//               source={require('../assets/images/pin.png')}
//               style={
//                 styles.markerImage
//               }
//               resizeMode="contain"
//             /> */}
//           </View>
//         </MapLibreGL.PointAnnotation>
//       </MapLibreGL.MapView>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={
//           moveToCurrentLocation
//         }>
//         <Text style={styles.gpsIcon}>
//           ◎
//         </Text>
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View style={styles.bottomCard}>
//         <View
//           style={styles.dragLine}
//         />

//         <Text style={styles.title}>
//           Current Location
//         </Text>

//         {/* <Text style={styles.text}>
//           Latitude:{' '}
//           {location.latitude.toFixed(
//             6,
//           )}
//         </Text>

//         <Text style={styles.text}>
//           Longitude:{' '}
//           {location.longitude.toFixed(
//             6,
//           )}
//         </Text> */}

//         <Text style={styles.address}>
//           {address}
//         </Text>
//       </View>
//     </View>
//   );
// }

// // STYLES

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#fff',
//   },

//   map: {
//     flex: 1,
//   },

//   // SEARCH BAR

//   searchContainer: {
//     position: 'absolute',
//     top: 55,
//     left: 15,
//     right: 15,
//     zIndex: 999,
//   },

//   searchInputContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',

//     backgroundColor: '#fff',

//     borderRadius: 30,

//     height: 55,

//     paddingHorizontal: 10,

//     shadowColor: '#000',

//     shadowOffset: {
//       width: 0,
//       height: 3,
//     },

//     shadowOpacity: 0.15,

//     shadowRadius: 5,

//     elevation: 8,
//   },

//   searchIcon: {
//     fontSize: 22,
//     marginLeft: 10,
//     color: '#444',
//   },

//   searchInput: {
//     flex: 1,
//     height: 55,
//     paddingHorizontal: 12,
//     fontSize: 16,
//     color: '#000',
//   },

//   clearButton: {
//     width: 28,
//     height: 28,

//     borderRadius: 14,

//     backgroundColor: '#eee',

//     alignItems: 'center',
//     justifyContent: 'center',

//     marginRight: 5,
//   },

//   clearText: {
//     fontSize: 14,
//     color: '#000',
//   },

//   // SEARCH RESULTS

//   resultList: {
//     backgroundColor: '#fff',

//     marginTop: 8,

//     borderRadius: 20,

//     maxHeight: 250,

//     shadowColor: '#000',

//     shadowOffset: {
//       width: 0,
//       height: 3,
//     },

//     shadowOpacity: 0.1,

//     shadowRadius: 5,

//     elevation: 8,
//   },

//   resultItem: {
//     padding: 15,

//     borderBottomWidth: 1,

//     borderBottomColor: '#f1f1f1',
//   },

//   resultText: {
//     color: '#000',
//     fontSize: 14,
//   },

//   // MARKER

//   markerContainer: {
//     alignItems: 'center',
//     justifyContent: 'center',
//   },

//   markerImage: {
//     width: 55,
//     height: 55,
//   },

//   // GPS BUTTON

//   gpsButton: {
//     position: 'absolute',

//     right: 20,
//     bottom: 230,

//     backgroundColor: '#fff',

//     width: 58,
//     height: 58,

//     borderRadius: 29,

//     alignItems: 'center',
//     justifyContent: 'center',

//     shadowColor: '#000',

//     shadowOffset: {
//       width: 0,
//       height: 3,
//     },

//     shadowOpacity: 0.2,

//     shadowRadius: 5,

//     elevation: 8,
//   },

//   gpsIcon: {
//     fontSize: 38,
//     color: '#007AFF',
//   },

//   // BOTTOM CARD

//   bottomCard: {
//     position: 'absolute',

//     bottom: 20,

//     left: 15,
//     right: 15,

//     backgroundColor: '#fff',

//     borderRadius: 25,

//     padding: 18,

//     shadowColor: '#000',

//     shadowOffset: {
//       width: 0,
//       height: 4,
//     },

//     shadowOpacity: 0.1,

//     shadowRadius: 8,

//     elevation: 10,
//   },

//   dragLine: {
//     width: 45,
//     height: 5,

//     borderRadius: 5,

//     backgroundColor: '#ddd',

//     alignSelf: 'center',

//     marginBottom: 15,
//   },

//   title: {
//     fontSize: 20,
//     fontWeight: '700',
//     color: '#000',
//     marginBottom: 10,
//   },

//   text: {
//     fontSize: 15,
//     color: '#333',
//     marginBottom: 5,
//   },

//   address: {
//     marginTop: 10,

//     fontSize: 14,

//     color: '#555',

//     lineHeight: 22,
//   },
// });

//working in progress5

// import React, {useEffect, useRef, useState} from 'react';

// import {
//   View,
//   StyleSheet,
//   Text,
//   PermissionsAndroid,
//   Platform,
//   TouchableOpacity,
//   TextInput,
//   FlatList,
//   Image,
//   ActivityIndicator,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// export default function MapScreen() {
//   const cameraRef = useRef<any>(null);

//   const searchTimeout = useRef<any>(null);

//   // CURRENT LIVE LOCATION
//   const [currentLocation, setCurrentLocation] =
//     useState({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   // SELECTED LOCATION
//   const [location, setLocation] = useState({
//     latitude: 22.5726,
//     longitude: 88.3639,
//   });

//   // ADDRESS
//   const [address, setAddress] = useState(
//     'Fetching address...',
//   );

//   // SEARCH
//   const [searchText, setSearchText] =
//     useState('');

//   const [searchResults, setSearchResults] =
//     useState<any[]>([]);

//   const [isSearching, setIsSearching] =
//     useState(false);

//   useEffect(() => {
//     requestPermission();
//   }, []);

//   // LOCATION PERMISSION
//   const requestPermission = async () => {
//     try {
//       if (Platform.OS === 'android') {
//         const granted =
//           await PermissionsAndroid.request(
//             PermissionsAndroid.PERMISSIONS
//               .ACCESS_FINE_LOCATION,
//           );

//         if (
//           granted ===
//           PermissionsAndroid.RESULTS.GRANTED
//         ) {
//           getCurrentLocation();
//         }
//       } else {
//         getCurrentLocation();
//       }
//     } catch (error) {
//       console.log(
//         'Permission Error:',
//         error,
//       );
//     }
//   };

//   // GET CURRENT LOCATION
//   const getCurrentLocation = () => {
//     Geolocation.getCurrentPosition(
//       position => {
//         const lat =
//           position.coords.latitude;

//         const lng =
//           position.coords.longitude;

//         setCurrentLocation({
//           latitude: lat,
//           longitude: lng,
//         });

//         updateLocation(lat, lng);
//       },

//       error => {
//         console.log(
//           'Location Error:',
//           error,
//         );
//       },

//       {
//         enableHighAccuracy: true,
//         timeout: 15000,
//         maximumAge: 10000,
//         forceRequestLocation: true,
//         showLocationDialog: true,
//       },
//     );
//   };

//   // UPDATE LOCATION
//   const updateLocation = async (
//     lat: number,
//     lng: number,
//   ) => {
//     setLocation({
//       latitude: lat,
//       longitude: lng,
//     });

//     // MOVE CAMERA
//     cameraRef.current?.setCamera({
//       centerCoordinate: [lng, lat],
//       zoomLevel: 15,
//       animationDuration: 1000,
//     });

//     // GET ADDRESS
//     getAddress(lat, lng);
//   };

//   // REVERSE GEOCODING
//   const getAddress = async (
//     lat: number,
//     lng: number,
//   ) => {
//     try {
//       const response = await axios.get(
//         'https://nominatim.openstreetmap.org/reverse',
//         {
//           params: {
//             format: 'json',
//             lat,
//             lon: lng,
//           },

//           headers: {
//             'User-Agent':
//               'ReactNativeApp',
//           },
//         },
//       );

//       if (response.data) {
//         setAddress(
//           response.data.display_name,
//         );
//       }
//     } catch (error) {
//       console.log(
//         'Address Error:',
//         error,
//       );

//       setAddress(
//         'Address not found',
//       );
//     }
//   };

//   // SEARCH LOCATION
//   const searchLocation = async (
//     text: string,
//   ) => {
//     setSearchText(text);

//     // CLEAR OLD TIMER
//     if (searchTimeout.current) {
//       clearTimeout(
//         searchTimeout.current,
//       );
//     }

//     // EMPTY SEARCH
//     if (text.trim().length < 3) {
//       setSearchResults([]);
//       return;
//     }

//     // DEBOUNCE SEARCH
//     searchTimeout.current =
//       setTimeout(async () => {
//         try {
//           setIsSearching(true);

//           const response =
//             await axios.get(
//               'https://nominatim.openstreetmap.org/search',
//               {
//                 params: {
//                   q: text,
//                   format: 'json',
//                   addressdetails: 1,
//                   limit: 10,
//                 },

//                 headers: {
//                   'User-Agent':
//                     'ReactNativeApp',
//                 },
//               },
//             );

//           setSearchResults(
//             response.data,
//           );
//         } catch (error) {
//           console.log(
//             'Search Error:',
//             error,
//           );
//         } finally {
//           setIsSearching(false);
//         }
//       }, 700);
//   };

//   // SELECT SEARCH LOCATION
//   const selectLocation = (
//     item: any,
//   ) => {
//     const lat = parseFloat(item.lat);

//     const lng = parseFloat(item.lon);

//     // UPDATE LOCATION
//     setLocation({
//       latitude: lat,
//       longitude: lng,
//     });

//     // MOVE CAMERA
//     cameraRef.current?.setCamera({
//       centerCoordinate: [lng, lat],
//       zoomLevel: 15,
//       animationDuration: 1500,
//     });

//     // UPDATE ADDRESS
//     setAddress(item.display_name);

//     // UPDATE SEARCH TEXT
//     setSearchText(
//       item.display_name,
//     );

//     // CLEAR SEARCH RESULTS
//     setSearchResults([]);
//   };

//   // CLEAR SEARCH
//   const clearSearch = () => {
//     setSearchText('');

//     setSearchResults([]);
//   };

//   // MAP CLICK
//   const onMapPress = (e: any) => {
//     const coordinates =
//       e.geometry.coordinates;

//     const lng = coordinates[0];

//     const lat = coordinates[1];

//     updateLocation(lat, lng);

//     clearSearch();
//   };

//   // RETURN TO CURRENT LOCATION
//   const moveToCurrentLocation =
//     () => {
//       setLocation({
//         latitude:
//           currentLocation.latitude,

//         longitude:
//           currentLocation.longitude,
//       });

//       cameraRef.current?.setCamera({
//         centerCoordinate: [
//           currentLocation.longitude,
//           currentLocation.latitude,
//         ],

//         zoomLevel: 15,

//         animationDuration: 1000,
//       });

//       getAddress(
//         currentLocation.latitude,
//         currentLocation.longitude,
//       );

//       clearSearch();
//     };

//   return (
//     <View style={styles.container}>
//       {/* SEARCH BAR */}
//       <View style={styles.searchContainer}>
//         <View
//           style={styles.searchInputContainer}>
//           {/* SEARCH ICON */}
//           <Text style={styles.searchIcon}>
//             🔍
//           </Text>

//           {/* INPUT */}
//           <TextInput
//             placeholder="Search location..."
//             placeholderTextColor="#666"
//             value={searchText}
//             onChangeText={
//               searchLocation
//             }
//             style={styles.searchInput}
//           />

//           {/* LOADING */}
//           {isSearching && (
//             <ActivityIndicator
//               size="small"
//               color="blue"
//               style={{
//                 marginRight: 10,
//               }}
//             />
//           )}

//           {/* CLEAR BUTTON */}
//           {searchText.length > 0 && (
//             <TouchableOpacity
//               onPress={clearSearch}
//               style={styles.clearButton}>
//               <Text
//                 style={styles.clearText}>
//                 ✖
//               </Text>
//             </TouchableOpacity>
//           )}
//         </View>

//         {/* SEARCH RESULTS */}
//         {searchResults.length >
//           0 && (
//           <FlatList
//             data={searchResults}
//             keyExtractor={(
//               item,
//               index,
//             ) => index.toString()}
//             style={styles.resultList}
//             keyboardShouldPersistTaps="handled"
//             renderItem={({item}) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectLocation(
//                     item,
//                   )
//                 }>
//                 <Text
//                   style={
//                     styles.resultText
//                   }>
//                   {item.display_name}
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         )}
//       </View>

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         logoEnabled={false}
//         compassEnabled={true}
//         onPress={onMapPress}>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={15}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         {/* DRAGGABLE MARKER */}
//         <MapLibreGL.PointAnnotation
//           id="selectedLocation"
//           coordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//           draggable
//           onDragEnd={e => {
//             const coords =
//               e.geometry.coordinates;

//             const lng =
//               coords[0];

//             const lat =
//               coords[1];

//             updateLocation(
//               lat,
//               lng,
//             );

//             clearSearch();
//           }}>
//           <View
//             style={
//               styles.markerContainer
//             }>
//             {/* <Image
//               source={require('../assets/images/pin.png')}
//               style={
//                 styles.markerImage
//               }
//               resizeMode="contain"
//             /> */}
//           </View>
//         </MapLibreGL.PointAnnotation>

//         {/* LIVE POLYGON */}
//         <MapLibreGL.ShapeSource
//           id="polygonSource"
//           shape={{
//             type: 'Feature',

//             properties: {},

//             geometry: {
//               type: 'Polygon',

//               coordinates: [[
//                 [
//                   location.longitude -
//                     0.002,
//                   location.latitude -
//                     0.002,
//                 ],

//                 [
//                   location.longitude +
//                     0.002,
//                   location.latitude -
//                     0.002,
//                 ],

//                 [
//                   location.longitude +
//                     0.002,
//                   location.latitude +
//                     0.002,
//                 ],

//                 [
//                   location.longitude -
//                     0.002,
//                   location.latitude +
//                     0.002,
//                 ],

//                 [
//                   location.longitude -
//                     0.002,
//                   location.latitude -
//                     0.002,
//                 ],
//               ]],
//             },
//           }}>

//           {/* POLYGON FILL */}
//           <MapLibreGL.FillLayer
//             id="polygonFill"
//             style={{
//               fillColor:
//                 'rgba(255,0,0,0.2)',
//             }}
//           />

//           {/* POLYGON BORDER */}
//           <MapLibreGL.LineLayer
//             id="polygonBorder"
//             style={{
//               lineColor: 'red',
//               lineWidth: 3,
//             }}
//           />
//         </MapLibreGL.ShapeSource>

//         {/* LIVE POLYLINE */}
//         <MapLibreGL.ShapeSource
//           id="lineSource"
//           shape={{
//             type: 'Feature',

//             properties: {},

//             geometry: {
//               type: 'LineString',

//               coordinates: [
//                 [
//                   currentLocation.longitude,
//                   currentLocation.latitude,
//                 ],

//                 [
//                   location.longitude,
//                   location.latitude,
//                 ],
//               ],
//             },
//           }}>
//           <MapLibreGL.LineLayer
//             id="lineLayer"
//             style={{
//               lineColor: 'blue',
//               lineWidth: 4,
//               lineOpacity: 0.8,
//             }}
//           />
//         </MapLibreGL.ShapeSource>
//       </MapLibreGL.MapView>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={
//           moveToCurrentLocation
//         }>
//         <Text style={styles.pinText}>
//           🔄
//         </Text>
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View style={styles.bottomCard}>
//         <Text style={styles.title}>
//           Selected Location
//         </Text>

//         {/* <Text style={styles.text}>
//           Latitude:{' '}
//           {location.latitude}
//         </Text>

//         <Text style={styles.text}>
//           Longitude:{' '}
//           {location.longitude}
//         </Text> */}

//         <Text style={styles.address}>
//           {address}
//         </Text>
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     flex: 1,
//   },

//   searchContainer: {
//     position: 'absolute',
//     top: 50,
//     left: 20,
//     right: 20,
//     zIndex: 999,
//   },

//   searchInputContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#fff',
//     borderRadius: 12,
//     elevation: 5,
//   },

//   searchIcon: {
//     fontSize: 18,
//     marginLeft: 15,
//   },

//   searchInput: {
//     flex: 1,
//     height: 50,
//     paddingHorizontal: 15,
//     fontSize: 16,
//     color: '#000',
//   },

//   clearButton: {
//     width: 30,
//     height: 30,
//     borderRadius: 15,
//     backgroundColor: '#eee',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginRight: 10,
//   },

//   clearText: {
//     fontSize: 14,
//     color: '#000',
//   },

//   resultList: {
//     backgroundColor: '#fff',
//     marginTop: 5,
//     borderRadius: 10,
//     maxHeight: 250,
//   },

//   resultItem: {
//     padding: 15,
//     borderBottomWidth: 1,
//     borderBottomColor: '#eee',
//   },

//   resultText: {
//     color: '#000',
//     fontSize: 14,
//   },

//   markerContainer: {
//     alignItems: 'center',
//     justifyContent: 'center',
//   },

//   markerImage: {
//     width: 45,
//     height: 45,
//   },

//   gpsButton: {
//     position: 'absolute',
//     right: 20,
//     bottom: 190,
//     backgroundColor: '#fff',
//     width: 60,
//     height: 60,
//     borderRadius: 30,
//     alignItems: 'center',
//     justifyContent: 'center',
//     elevation: 5,
//   },

//   pinText: {
//     fontSize: 30,
//   },

//   bottomCard: {
//     position: 'absolute',
//     bottom: 20,
//     left: 20,
//     right: 20,
//     backgroundColor: '#fff',
//     borderRadius: 15,
//     padding: 16,
//     elevation: 5,
//   },

//   title: {
//     fontSize: 18,
//     fontWeight: 'bold',
//     marginBottom: 10,
//     color: '#000',
//   },

//   text: {
//     fontSize: 15,
//     marginBottom: 5,
//     color: '#000',
//   },

//   address: {
//     marginTop: 10,
//     fontSize: 14,
//     color: '#333',
//     lineHeight: 20,
//   },
// });

// works in progress4

// import React, { useEffect, useRef, useState } from 'react';

// import {
//   View,
//   StyleSheet,
//   Text,
//   PermissionsAndroid,
//   Platform,
//   TouchableOpacity,
//   TextInput,
//   FlatList,
//   Image,
//   ActivityIndicator,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// export default function MapScreen() {
//   const cameraRef = useRef<any>(null);

//   const searchTimeout = useRef<any>(null);

//   // CURRENT LIVE LOCATION
//   const [currentLocation, setCurrentLocation] = useState({
//     latitude: 22.5726,
//     longitude: 88.3639,
//   });

//   // SELECTED LOCATION
//   const [location, setLocation] = useState({
//     latitude: 22.5726,
//     longitude: 88.3639,
//   });

//   // ADDRESS
//   const [address, setAddress] = useState('Fetching address...');

//   // SEARCH
//   const [searchText, setSearchText] = useState('');

//   const [searchResults, setSearchResults] = useState<any[]>([]);

//   const [isSearching, setIsSearching] = useState(false);

//   useEffect(() => {
//     requestPermission();
//   }, []);

//   // LOCATION PERMISSION
//   const requestPermission = async () => {
//     try {
//       if (Platform.OS === 'android') {
//         const granted = await PermissionsAndroid.request(
//           PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
//         );

//         if (granted === PermissionsAndroid.RESULTS.GRANTED) {
//           getCurrentLocation();
//         }
//       } else {
//         getCurrentLocation();
//       }
//     } catch (error) {
//       console.log('Permission Error:', error);
//     }
//   };

//   // GET CURRENT LOCATION
//   const getCurrentLocation = () => {
//     Geolocation.getCurrentPosition(
//       position => {
//         const lat = position.coords.latitude;

//         const lng = position.coords.longitude;

//         setCurrentLocation({
//           latitude: lat,
//           longitude: lng,
//         });

//         updateLocation(lat, lng);
//       },

//       error => {
//         console.log('Location Error:', error);
//       },

//       {
//         enableHighAccuracy: true,
//         timeout: 15000,
//         maximumAge: 10000,
//         forceRequestLocation: true,
//         showLocationDialog: true,
//       },
//     );
//   };

//   // UPDATE LOCATION
//   const updateLocation = async (lat: number, lng: number) => {
//     setLocation({
//       latitude: lat,
//       longitude: lng,
//     });

//     // MOVE CAMERA
//     cameraRef.current?.setCamera({
//       centerCoordinate: [lng, lat],
//       zoomLevel: 15,
//       animationDuration: 1000,
//     });

//     // GET ADDRESS
//     getAddress(lat, lng);
//   };

//   // REVERSE GEOCODING
//   const getAddress = async (lat: number, lng: number) => {
//     try {
//       const response = await axios.get(
//         'https://nominatim.openstreetmap.org/reverse',
//         {
//           params: {
//             format: 'json',
//             lat,
//             lon: lng,
//           },

//           headers: {
//             'User-Agent': 'ReactNativeApp',
//           },
//         },
//       );

//       if (response.data) {
//         setAddress(response.data.display_name);
//       }
//     } catch (error) {
//       console.log('Address Error:', error);

//       setAddress('Address not found');
//     }
//   };

//   // SEARCH LOCATION
//   const searchLocation = async (text: string) => {
//     setSearchText(text);

//     // CLEAR OLD TIMER
//     if (searchTimeout.current) {
//       clearTimeout(searchTimeout.current);
//     }

//     // EMPTY SEARCH
//     if (text.trim().length < 3) {
//       setSearchResults([]);
//       return;
//     }

//     // DEBOUNCE SEARCH
//     searchTimeout.current = setTimeout(async () => {
//       try {
//         setIsSearching(true);

//         const response = await axios.get(
//           'https://nominatim.openstreetmap.org/search',
//           {
//             params: {
//               q: text,
//               format: 'json',
//               addressdetails: 1,
//               limit: 10,
//             },

//             headers: {
//               'User-Agent': 'ReactNativeApp',
//             },
//           },
//         );

//         setSearchResults(response.data);
//       } catch (error) {
//         console.log('Search Error:', error);
//       } finally {
//         setIsSearching(false);
//       }
//     }, 700);
//   };

//   // SELECT SEARCH LOCATION
//   const selectLocation = (item: any) => {
//     const lat = parseFloat(item.lat);

//     const lng = parseFloat(item.lon);

//     // UPDATE LOCATION
//     setLocation({
//       latitude: lat,
//       longitude: lng,
//     });

//     // MOVE CAMERA
//     cameraRef.current?.setCamera({
//       centerCoordinate: [lng, lat],
//       zoomLevel: 15,
//       animationDuration: 1500,
//     });

//     // UPDATE ADDRESS
//     setAddress(item.display_name);

//     // UPDATE SEARCH TEXT
//     setSearchText(item.display_name);

//     // CLEAR SEARCH RESULTS
//     setSearchResults([]);
//   };

//   // CLEAR SEARCH
//   const clearSearch = () => {
//     setSearchText('');

//     setSearchResults([]);
//   };

//   // MAP CLICK
//   const onMapPress = (e: any) => {
//     const coordinates = e.geometry.coordinates;

//     const lng = coordinates[0];

//     const lat = coordinates[1];

//     updateLocation(lat, lng);

//     clearSearch();
//   };

//   // RETURN TO CURRENT LOCATION
//   const moveToCurrentLocation = () => {
//     setLocation({
//       latitude: currentLocation.latitude,

//       longitude: currentLocation.longitude,
//     });

//     cameraRef.current?.setCamera({
//       centerCoordinate: [currentLocation.longitude, currentLocation.latitude],

//       zoomLevel: 15,

//       animationDuration: 1000,
//     });

//     getAddress(currentLocation.latitude, currentLocation.longitude);

//     clearSearch();
//   };

//   return (
//     <View style={styles.container}>
//       {/* SEARCH BAR */}
//       <View style={styles.searchContainer}>
//         <View style={styles.searchInputContainer}>
//           {/* SEARCH ICON */}
//           <Text style={styles.searchIcon}>🔍</Text>

//           {/* INPUT */}
//           <TextInput
//             placeholder="Search location..."
//             placeholderTextColor="#666"
//             value={searchText}
//             onChangeText={searchLocation}
//             style={styles.searchInput}
//           />

//           {/* LOADING */}
//           {isSearching && (
//             <ActivityIndicator
//               size="small"
//               color="blue"
//               style={{
//                 marginRight: 10,
//               }}
//             />
//           )}

//           {/* CLEAR BUTTON */}
//           {searchText.length > 0 && (
//             <TouchableOpacity onPress={clearSearch} style={styles.clearButton}>
//               <Text style={styles.clearText}>✖</Text>
//             </TouchableOpacity>
//           )}
//         </View>

//         {/* SEARCH RESULTS */}
//         {searchResults.length > 0 && (
//           <FlatList
//             data={searchResults}
//             keyExtractor={(item, index) => index.toString()}
//             style={styles.resultList}
//             keyboardShouldPersistTaps="handled"
//             renderItem={({ item }) => (
//               <TouchableOpacity
//                 style={styles.resultItem}
//                 onPress={() => selectLocation(item)}
//               >
//                 <Text style={styles.resultText}>{item.display_name}</Text>
//               </TouchableOpacity>
//             )}
//           />
//         )}
//       </View>

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         logoEnabled={false}
//         compassEnabled={true}
//         onPress={onMapPress}
//       >
//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={15}
//           centerCoordinate={[location.longitude, location.latitude]}
//         />

//         {/* DRAGGABLE MARKER */}
//         <MapLibreGL.PointAnnotation
//           id="selectedLocation"
//           coordinate={[location.longitude, location.latitude]}
//           draggable
//           onDragEnd={e => {
//             const coords = e.geometry.coordinates;

//             const lng = coords[0];

//             const lat = coords[1];

//             updateLocation(lat, lng);

//             clearSearch();
//           }}
//         >
//           <View style={styles.markerContainer}>
//             {/* <Image
//               source={require('../assets/images/pin.png')}
//               style={
//                 styles.markerImage
//               }
//               resizeMode="contain"
//             /> */}
//           </View>
//         </MapLibreGL.PointAnnotation>

//         {/* POLYGON */}
//         <MapLibreGL.ShapeSource
//           id="polygonSource"
//           shape={{
//             type: 'Feature',
//             properties: {},
//             geometry: {
//               type: 'Polygon',

//               coordinates: [
//                 [
//                   [88.36, 22.57],
//                   [88.37, 22.57],
//                   [88.37, 22.58],
//                   [88.36, 22.58],
//                   [88.36, 22.57],
//                 ],
//               ],
//             },
//           }}
//         >
//           {/* POLYGON FILL */}
//           <MapLibreGL.FillLayer
//             id="polygonFill"
//             style={{
//               fillColor: 'rgba(255,0,0,0.3)',
//             }}
//           />

//           {/* POLYGON BORDER */}
//           <MapLibreGL.LineLayer
//             id="polygonBorder"
//             style={{
//               lineColor: 'red',
//               lineWidth: 3,
//             }}
//           />
//         </MapLibreGL.ShapeSource>

//         {/* POLYLINE */}
//         <MapLibreGL.ShapeSource
//           id="lineSource"
//           shape={{
//             type: 'Feature',
//             properties: {},
//             geometry: {
//               type: 'LineString',

//               coordinates: [
//                 [currentLocation.longitude, currentLocation.latitude],

//                 [location.longitude, location.latitude],
//               ],
//             },
//           }}
//         >
//           <MapLibreGL.LineLayer
//             id="lineLayer"
//             style={{
//               lineColor: 'blue',
//               lineWidth: 4,
//             }}
//           />
//         </MapLibreGL.ShapeSource>
//       </MapLibreGL.MapView>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={moveToCurrentLocation}
//       >
//         <Text style={styles.locationMap}>
//           <Image
//             source={require('../assets/images/location.png')}
//             style={styles.markerImage}
//             resizeMode="contain"
//           />
//         </Text>
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View style={styles.bottomCard}>
//         <Text style={styles.title}>Current Location</Text>

//         {/* <Text style={styles.text}>Latitude: {location.latitude}</Text>

//         <Text style={styles.text}>Longitude: {location.longitude}</Text> */}

//         <Text style={styles.address}>{address}</Text>
//       </View>
//     </View>
//   );
// }

// // STYLES
// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     flex: 1,
//   },

//   searchContainer: {
//     position: 'absolute',
//     top: 50,
//     left: 20,
//     right: 20,
//     zIndex: 999,
//   },

//   searchInputContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#fff',
//     borderRadius: 12,
//     elevation: 5,
//   },

//   searchIcon: {
//     fontSize: 18,
//     marginLeft: 15,
//   },

//   searchInput: {
//     flex: 1,
//     height: 50,
//     paddingHorizontal: 15,
//     fontSize: 16,
//     color: '#000',
//   },

//   clearButton: {
//     width: 30,
//     height: 30,
//     borderRadius: 15,
//     backgroundColor: '#eee',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginRight: 10,
//   },

//   clearText: {
//     fontSize: 14,
//     color: '#000',
//   },

//   resultList: {
//     backgroundColor: '#fff',
//     marginTop: 5,
//     borderRadius: 10,
//     maxHeight: 250,
//   },

//   resultItem: {
//     padding: 15,
//     borderBottomWidth: 1,
//     borderBottomColor: '#eee',
//   },

//   resultText: {
//     color: '#000',
//     fontSize: 14,
//   },

//   markerContainer: {
//     alignItems: 'center',
//     justifyContent: 'center',
//   },

//   markerImage: {
//     width: 45,
//     height: 45,
//   },

//   gpsButton: {
//     position: 'absolute',
//     right: 20,
//     bottom: 190,
//     backgroundColor: '#fff',
//     width: 60,
//     height: 60,
//     borderRadius: 30,
//     alignItems: 'center',
//     justifyContent: 'center',
//     elevation: 5,
//   },

//   pinText: {
//     fontSize: 30,
//   },
//   locationMap: {
//    height: 40,
//     width: 40,
//   },
//   bottomCard: {
//     position: 'absolute',
//     bottom: 20,
//     left: 20,
//     right: 20,
//     backgroundColor: '#fff',
//     borderRadius: 15,
//     padding: 16,
//     elevation: 5,
//   },

//   title: {
//     fontSize: 18,
//     fontWeight: 'bold',
//     marginBottom: 10,
//     color: '#000',
//   },

//   text: {
//     fontSize: 15,
//     marginBottom: 5,
//     color: '#000',
//   },

//   address: {
//     marginTop: 10,
//     fontSize: 14,
//     color: '#333',
//     lineHeight: 20,
//   },
// });

//works in progress3

// import React, {useEffect, useRef, useState} from 'react';

// import {
//   View,
//   StyleSheet,
//   Text,
//   PermissionsAndroid,
//   Platform,
//   TouchableOpacity,
//   TextInput,
//   FlatList,
//   Image,
//   ActivityIndicator,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// export default function MapScreen() {
//   const cameraRef = useRef<any>(null);

//   const searchTimeout = useRef<any>(null);

//   // CURRENT LIVE LOCATION
//   const [currentLocation, setCurrentLocation] =
//     useState({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   // SELECTED LOCATION
//   const [location, setLocation] = useState({
//     latitude: 22.5726,
//     longitude: 88.3639,
//   });

//   // ADDRESS
//   const [address, setAddress] = useState(
//     'Fetching address...',
//   );

//   // SEARCH
//   const [searchText, setSearchText] =
//     useState('');

//   const [searchResults, setSearchResults] =
//     useState<any[]>([]);

//   const [isSearching, setIsSearching] =
//     useState(false);

//   useEffect(() => {
//     requestPermission();
//   }, []);

//   // LOCATION PERMISSION
//   const requestPermission = async () => {
//     try {
//       if (Platform.OS === 'android') {
//         const granted =
//           await PermissionsAndroid.request(
//             PermissionsAndroid.PERMISSIONS
//               .ACCESS_FINE_LOCATION,
//           );

//         if (
//           granted ===
//           PermissionsAndroid.RESULTS.GRANTED
//         ) {
//           getCurrentLocation();
//         }
//       } else {
//         getCurrentLocation();
//       }
//     } catch (error) {
//       console.log(
//         'Permission Error:',
//         error,
//       );
//     }
//   };

//   // GET CURRENT LOCATION
//   const getCurrentLocation = () => {
//     Geolocation.getCurrentPosition(
//       position => {
//         const lat =
//           position.coords.latitude;

//         const lng =
//           position.coords.longitude;

//         setCurrentLocation({
//           latitude: lat,
//           longitude: lng,
//         });

//         updateLocation(lat, lng);
//       },

//       error => {
//         console.log(
//           'Location Error:',
//           error,
//         );
//       },

//       {
//         enableHighAccuracy: true,
//         timeout: 15000,
//         maximumAge: 10000,
//         forceRequestLocation: true,
//         showLocationDialog: true,
//       },
//     );
//   };

//   // UPDATE LOCATION
//   const updateLocation = async (
//     lat: number,
//     lng: number,
//   ) => {
//     setLocation({
//       latitude: lat,
//       longitude: lng,
//     });

//     // MOVE CAMERA
//     cameraRef.current?.setCamera({
//       centerCoordinate: [lng, lat],
//       zoomLevel: 15,
//       animationDuration: 1000,
//     });

//     // GET ADDRESS
//     getAddress(lat, lng);
//   };

//   // REVERSE GEOCODING
//   const getAddress = async (
//     lat: number,
//     lng: number,
//   ) => {
//     try {
//       const response = await axios.get(
//         'https://nominatim.openstreetmap.org/reverse',
//         {
//           params: {
//             format: 'json',
//             lat,
//             lon: lng,
//           },

//           headers: {
//             'User-Agent':
//               'ReactNativeApp',
//           },
//         },
//       );

//       if (response.data) {
//         setAddress(
//           response.data.display_name,
//         );
//       }
//     } catch (error) {
//       console.log(
//         'Address Error:',
//         error,
//       );

//       setAddress(
//         'Address not found',
//       );
//     }
//   };

//   // SEARCH LOCATION
//   const searchLocation = async (
//     text: string,
//   ) => {
//     setSearchText(text);

//     // CLEAR OLD TIMER
//     if (searchTimeout.current) {
//       clearTimeout(
//         searchTimeout.current,
//       );
//     }

//     // EMPTY SEARCH
//     if (text.trim().length < 3) {
//       setSearchResults([]);
//       return;
//     }

//     // DEBOUNCE SEARCH
//     searchTimeout.current =
//       setTimeout(async () => {
//         try {
//           setIsSearching(true);

//           const response =
//             await axios.get(
//               'https://nominatim.openstreetmap.org/search',
//               {
//                 params: {
//                   q: text,
//                   format: 'json',
//                   addressdetails: 1,
//                   limit: 10,
//                 },

//                 headers: {
//                   'User-Agent':
//                     'ReactNativeApp',
//                 },
//               },
//             );

//           setSearchResults(
//             response.data,
//           );
//         } catch (error) {
//           console.log(
//             'Search Error:',
//             error,
//           );
//         } finally {
//           setIsSearching(false);
//         }
//       }, 700);
//   };

//   // SELECT SEARCH LOCATION
//   const selectLocation = (
//     item: any,
//   ) => {
//     const lat = parseFloat(item.lat);

//     const lng = parseFloat(item.lon);

//     // UPDATE LOCATION
//     setLocation({
//       latitude: lat,
//       longitude: lng,
//     });

//     // MOVE CAMERA
//     cameraRef.current?.setCamera({
//       centerCoordinate: [lng, lat],
//       zoomLevel: 15,
//       animationDuration: 1500,
//     });

//     // UPDATE ADDRESS
//     setAddress(item.display_name);

//     // UPDATE SEARCH TEXT
//     setSearchText(
//       item.display_name,
//     );

//     // CLEAR SEARCH RESULTS
//     setSearchResults([]);
//   };

//   // MAP CLICK
//   const onMapPress = (e: any) => {
//     const coordinates =
//       e.geometry.coordinates;

//     const lng = coordinates[0];

//     const lat = coordinates[1];

//     updateLocation(lat, lng);
//   };

//   // RETURN TO CURRENT LOCATION
//   const moveToCurrentLocation =
//     () => {
//       setLocation({
//         latitude:
//           currentLocation.latitude,

//         longitude:
//           currentLocation.longitude,
//       });

//       cameraRef.current?.setCamera({
//         centerCoordinate: [
//           currentLocation.longitude,
//           currentLocation.latitude,
//         ],

//         zoomLevel: 15,

//         animationDuration: 1000,
//       });

//       getAddress(
//         currentLocation.latitude,
//         currentLocation.longitude,
//       );
//     };

//   return (
//     <View style={styles.container}>
//       {/* SEARCH BAR */}
//       <View style={styles.searchContainer}>
//         <View
//           style={styles.searchInputContainer}>
//           <TextInput
//             placeholder="Search location..."
//             placeholderTextColor="#666"
//             value={searchText}
//             onChangeText={
//               searchLocation
//             }
//             style={styles.searchInput}
//           />

//           {isSearching && (
//             <ActivityIndicator
//               size="small"
//               color="blue"
//               style={{
//                 marginRight: 10,
//               }}
//             />
//           )}
//         </View>

//         {/* SEARCH RESULTS */}
//         {searchResults.length >
//           0 && (
//           <FlatList
//             data={searchResults}
//             keyExtractor={(
//               item,
//               index,
//             ) => index.toString()}
//             style={styles.resultList}
//             keyboardShouldPersistTaps="handled"
//             renderItem={({item}) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectLocation(
//                     item,
//                   )
//                 }>
//                 <Text
//                   style={
//                     styles.resultText
//                   }>
//                   {item.display_name}
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         )}
//       </View>

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         logoEnabled={false}
//         compassEnabled={true}
//         onPress={onMapPress}>
//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={15}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         {/* DRAGGABLE MARKER */}
//         <MapLibreGL.PointAnnotation
//           id="selectedLocation"
//           coordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//           draggable
//           onDragEnd={e => {
//             const coords =
//               e.geometry.coordinates;

//             const lng =
//               coords[0];

//             const lat =
//               coords[1];

//             updateLocation(
//               lat,
//               lng,
//             );
//           }}>
//           <View
//             style={
//               styles.markerContainer
//             }>
//             {/* <Image
//               source={require('../assets/images/pin.png')}
//               style={
//                 styles.markerImage
//               }
//               resizeMode="contain"
//             /> */}
//           </View>
//         </MapLibreGL.PointAnnotation>

//         {/* POLYGON */}
//         <MapLibreGL.ShapeSource
//           id="polygonSource"
//           shape={{
//             type: 'Feature',
//             properties: {},
//             geometry: {
//               type: 'Polygon',

//               coordinates: [[
//                 [88.36, 22.57],
//                 [88.37, 22.57],
//                 [88.37, 22.58],
//                 [88.36, 22.58],
//                 [88.36, 22.57],
//               ]],
//             },
//           }}>
//           {/* FILL */}
//           <MapLibreGL.FillLayer
//             id="polygonFill"
//             style={{
//               fillColor:
//                 'rgba(255,0,0,0.3)',
//             }}
//           />

//           {/* BORDER */}
//           <MapLibreGL.LineLayer
//             id="polygonBorder"
//             style={{
//               lineColor: 'red',
//               lineWidth: 3,
//             }}
//           />
//         </MapLibreGL.ShapeSource>

//         {/* POLYLINE */}
//         <MapLibreGL.ShapeSource
//           id="lineSource"
//           shape={{
//             type: 'Feature',
//             properties: {},
//             geometry: {
//               type: 'LineString',

//               coordinates: [
//                 [
//                   currentLocation.longitude,
//                   currentLocation.latitude,
//                 ],

//                 [
//                   location.longitude,
//                   location.latitude,
//                 ],
//               ],
//             },
//           }}>
//           <MapLibreGL.LineLayer
//             id="lineLayer"
//             style={{
//               lineColor: 'blue',
//               lineWidth: 4,
//             }}
//           />
//         </MapLibreGL.ShapeSource>
//       </MapLibreGL.MapView>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={
//           moveToCurrentLocation
//         }>
//         <Text style={styles.locationMap}>
//           <Image
//               source={require('../assets/images/location.png')}
//               style={
//                 styles.markerImage
//               }
//               resizeMode="contain"
//             />
//         </Text>
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View style={styles.bottomCard}>
//         <Text style={styles.title}>
//           Current Location
//         </Text>

//         {/* <Text style={styles.text}>
//           Latitude:{' '}
//           {location.latitude}
//         </Text>

//         <Text style={styles.text}>
//           Longitude:{' '}
//           {location.longitude}
//         </Text> */}

//         <Text style={styles.address}>
//           {address}
//         </Text>
//       </View>
//     </View>
//   );
// }

// // STYLES
// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     flex: 1,
//   },

//   searchContainer: {
//     position: 'absolute',
//     top: 50,
//     left: 20,
//     right: 20,
//     zIndex: 999,
//   },

//   searchInputContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#fff',
//     borderRadius: 12,
//     elevation: 5,
//   },

//   searchInput: {
//     flex: 1,
//     height: 50,
//     paddingHorizontal: 15,
//     fontSize: 16,
//     color: '#000',
//   },

//   resultList: {
//     backgroundColor: '#fff',
//     marginTop: 5,
//     borderRadius: 10,
//     maxHeight: 250,
//   },

//   resultItem: {
//     padding: 15,
//     borderBottomWidth: 1,
//     borderBottomColor: '#eee',
//   },

//   resultText: {
//     color: '#000',
//     fontSize: 14,
//   },

//   markerContainer: {
//     alignItems: 'center',
//     justifyContent: 'center',
//   },

//   markerImage: {
//     width: 45,
//     height: 45,
//   },

//   gpsButton: {
//     position: 'absolute',
//     right: 20,
//     bottom: 190,
//     backgroundColor: '#fff',
//     width: 60,
//     height: 60,
//     borderRadius: 30,
//     alignItems: 'center',
//     justifyContent: 'center',
//     elevation: 5,
//   },

//   pinText: {
//     fontSize: 30,
//   },
//   locationMap: {
//    height: 40,
//     width: 40,
//   },

//   bottomCard: {
//     position: 'absolute',
//     bottom: 20,
//     left: 20,
//     right: 20,
//     backgroundColor: '#fff',
//     borderRadius: 15,
//     padding: 16,
//     elevation: 5,
//   },

//   title: {
//     fontSize: 18,
//     fontWeight: 'bold',
//     marginBottom: 10,
//     color: '#000',
//   },

//   text: {
//     fontSize: 15,
//     marginBottom: 5,
//     color: '#000',
//   },

//   address: {
//     marginTop: 10,
//     fontSize: 14,
//     color: '#333',
//     lineHeight: 20,
//   },
// });

//works in progress2

// import React, {useEffect, useRef, useState} from 'react';

// import {
//   View,
//   StyleSheet,
//   Text,
//   PermissionsAndroid,
//   Platform,
//   TouchableOpacity,
//   TextInput,
//   FlatList,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// export default function MapScreen() {
//   const cameraRef = useRef<any>(null);

//   // CURRENT LIVE LOCATION
//   const [currentLocation, setCurrentLocation] =
//     useState({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   // SELECTED LOCATION
//   const [location, setLocation] = useState({
//     latitude: 22.5726,
//     longitude: 88.3639,
//   });

//   const [address, setAddress] = useState(
//     'Fetching address...',
//   );

//   // SEARCH
//   const [searchText, setSearchText] = useState('');

//   const [searchResults, setSearchResults] = useState<
//     any[]
//   >([]);

//   useEffect(() => {
//     requestPermission();
//   }, []);

//   // LOCATION PERMISSION
//   const requestPermission = async () => {
//     try {
//       if (Platform.OS === 'android') {
//         const granted = await PermissionsAndroid.request(
//           PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
//         );

//         if (
//           granted === PermissionsAndroid.RESULTS.GRANTED
//         ) {
//           getCurrentLocation();
//         }
//       } else {
//         getCurrentLocation();
//       }
//     } catch (error) {
//       console.log('Permission Error:', error);
//     }
//   };

//   // GET CURRENT LOCATION
//   const getCurrentLocation = () => {
//     Geolocation.getCurrentPosition(
//       position => {
//         const lat = position.coords.latitude;
//         const lng = position.coords.longitude;

//         setCurrentLocation({
//           latitude: lat,
//           longitude: lng,
//         });

//         updateLocation(lat, lng);
//       },

//       error => {
//         console.log('Location Error:', error);
//       },

//       {
//         enableHighAccuracy: true,
//         timeout: 15000,
//         maximumAge: 10000,
//         forceRequestLocation: true,
//         showLocationDialog: true,
//       },
//     );
//   };

//   // UPDATE LOCATION
//   const updateLocation = async (
//     lat: number,
//     lng: number,
//   ) => {
//     setLocation({
//       latitude: lat,
//       longitude: lng,
//     });

//     cameraRef.current?.setCamera({
//       centerCoordinate: [lng, lat],
//       zoomLevel: 15,
//       animationDuration: 1000,
//     });

//     getAddress(lat, lng);
//   };

//   // GET ADDRESS
//   const getAddress = async (
//     lat: number,
//     lng: number,
//   ) => {
//     try {
//       const response = await axios.get(
//         'https://nominatim.openstreetmap.org/reverse',
//         {
//           params: {
//             format: 'json',
//             lat,
//             lon: lng,
//           },

//           headers: {
//             'User-Agent': 'ReactNativeApp',
//           },
//         },
//       );

//       if (response.data) {
//         setAddress(response.data.display_name);
//       }
//     } catch (error) {
//       console.log('Address Error:', error);
//     }
//   };

//   // SEARCH ADDRESS
//   const searchLocation = async (
//     text: string,
//   ) => {
//     setSearchText(text);

//     if (text.length < 3) {
//       setSearchResults([]);
//       return;
//     }

//     try {
//       const response = await axios.get(
//         'https://nominatim.openstreetmap.org/search',
//         {
//           params: {
//             q: text,
//             format: 'json',
//             addressdetails: 1,
//             limit: 5,
//           },

//           headers: {
//             'User-Agent': 'ReactNativeApp',
//           },
//         },
//       );

//       setSearchResults(response.data);
//     } catch (error) {
//       console.log('Search Error:', error);
//     }
//   };

//   // SELECT SEARCHED LOCATION
//   const selectLocation = (item: any) => {
//     const lat = parseFloat(item.lat);
//     const lng = parseFloat(item.lon);

//     updateLocation(lat, lng);

//     setAddress(item.display_name);

//     setSearchText(item.display_name);

//     setSearchResults([]);
//   };

//   // MAP CLICK
//   const onMapPress = (e: any) => {
//     const coordinates = e.geometry.coordinates;

//     const lng = coordinates[0];
//     const lat = coordinates[1];

//     updateLocation(lat, lng);
//   };

//   // RETURN TO LIVE LOCATION
//   const moveToCurrentLocation = () => {
//     updateLocation(
//       currentLocation.latitude,
//       currentLocation.longitude,
//     );
//   };

//   return (
//     <View style={styles.container}>
//       {/* SEARCH BAR */}
//       <View style={styles.searchContainer}>
//         <TextInput
//           placeholder="Search location..."
//           placeholderTextColor="#666"
//           value={searchText}
//           onChangeText={searchLocation}
//           style={styles.searchInput}
//         />

//         {/* SEARCH RESULTS */}
//         {searchResults.length > 0 && (
//           <FlatList
//             data={searchResults}
//             keyExtractor={(item, index) =>
//               index.toString()
//             }
//             style={styles.resultList}
//             renderItem={({item}) => (
//               <TouchableOpacity
//                 style={styles.resultItem}
//                 onPress={() =>
//                   selectLocation(item)
//                 }
//               >
//                 <Text style={styles.resultText}>
//                   {item.display_name}
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         )}
//       </View>

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         logoEnabled={false}
//         compassEnabled={true}
//         onPress={onMapPress}
//       >
//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={15}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         {/* MARKER */}
//         <MapLibreGL.PointAnnotation
//           id="selectedLocation"
//           coordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//           draggable
//           onDragEnd={e => {
//             const coords = e.geometry.coordinates;

//             updateLocation(
//               coords[1],
//               coords[0],
//             );
//           }}
//         >
//           <View style={styles.markerContainer}>
//             <Text style={styles.markerText}>
//               📍
//             </Text>
//           </View>
//         </MapLibreGL.PointAnnotation>
//       </MapLibreGL.MapView>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={moveToCurrentLocation}
//       >
//         <Text style={styles.pinText}>
//           📍
//         </Text>
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View style={styles.bottomCard}>
//         <Text style={styles.title}>
//           Selected Location
//         </Text>

//         <Text style={styles.text}>
//           Latitude: {location.latitude}
//         </Text>

//         <Text style={styles.text}>
//           Longitude: {location.longitude}
//         </Text>

//         <Text style={styles.address}>
//           {address}
//         </Text>
//       </View>
//     </View>
//   );
// }

// // STYLES
// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     flex: 1,
//   },

//   searchContainer: {
//     position: 'absolute',
//     top: 50,
//     left: 20,
//     right: 20,
//     zIndex: 999,
//   },

//   searchInput: {
//     backgroundColor: '#fff',
//     height: 50,
//     borderRadius: 12,
//     paddingHorizontal: 15,
//     fontSize: 16,
//     elevation: 5,
//     color: '#000',
//   },

//   resultList: {
//     backgroundColor: '#fff',
//     marginTop: 5,
//     borderRadius: 10,
//     maxHeight: 220,
//   },

//   resultItem: {
//     padding: 15,
//     borderBottomWidth: 1,
//     borderBottomColor: '#eee',
//   },

//   resultText: {
//     color: '#000',
//     fontSize: 14,
//   },

//   markerContainer: {
//     alignItems: 'center',
//     justifyContent: 'center',
//   },

//   markerText: {
//     fontSize: 35,
//   },

//   gpsButton: {
//     position: 'absolute',
//     right: 20,
//     bottom: 190,
//     backgroundColor: '#fff',
//     width: 60,
//     height: 60,
//     borderRadius: 30,
//     alignItems: 'center',
//     justifyContent: 'center',
//     elevation: 5,
//   },

//   pinText: {
//     fontSize: 30,
//   },

//   bottomCard: {
//     position: 'absolute',
//     bottom: 20,
//     left: 20,
//     right: 20,
//     backgroundColor: '#fff',
//     borderRadius: 15,
//     padding: 16,
//     elevation: 5,
//   },

//   title: {
//     fontSize: 18,
//     fontWeight: 'bold',
//     marginBottom: 10,
//     color: '#000',
//   },

//   text: {
//     fontSize: 15,
//     marginBottom: 5,
//     color: '#000',
//   },

//   address: {
//     marginTop: 10,
//     fontSize: 14,
//     color: '#333',
//     lineHeight: 20,
//   },
// });

// import React, {useEffect, useRef, useState} from 'react';

// import {
//   View,
//   StyleSheet,
//   Text,
//   PermissionsAndroid,
//   Platform,
//   TouchableOpacity,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// import Icon from 'react-native-vector-icons/MaterialIcons';

// MapLibreGL.setAccessToken(null);

// export default function MapScreen() {
//   const cameraRef = useRef<any>(null);

//   // CURRENT LIVE LOCATION
//   const [currentLocation, setCurrentLocation] =
//     useState({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   // SELECTED LOCATION
//   const [location, setLocation] = useState({
//     latitude: 22.5726,
//     longitude: 88.3639,
//   });

//   const [address, setAddress] = useState(
//     'Fetching address...',
//   );

//   useEffect(() => {
//     requestPermission();
//   }, []);

//   // LOCATION PERMISSION
//   const requestPermission = async () => {
//     if (Platform.OS === 'android') {
//       const granted = await PermissionsAndroid.request(
//         PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
//       );

//       if (
//         granted === PermissionsAndroid.RESULTS.GRANTED
//       ) {
//         getCurrentLocation();
//       }
//     } else {
//       getCurrentLocation();
//     }
//   };

//   // GET LIVE GPS
//   const getCurrentLocation = () => {
//     Geolocation.getCurrentPosition(
//       position => {
//         const lat = position.coords.latitude;
//         const lng = position.coords.longitude;

//         setCurrentLocation({
//           latitude: lat,
//           longitude: lng,
//         });

//         updateLocation(lat, lng);
//       },

//       error => {
//         console.log(error);
//       },

//       {
//         enableHighAccuracy: true,
//       },
//     );
//   };

//   // UPDATE LOCATION
//   const updateLocation = async (
//     lat: number,
//     lng: number,
//   ) => {
//     setLocation({
//       latitude: lat,
//       longitude: lng,
//     });

//     cameraRef.current?.setCamera({
//       centerCoordinate: [lng, lat],
//       zoomLevel: 15,
//       animationDuration: 1000,
//     });

//     getAddress(lat, lng);
//   };

//   // GET ADDRESS
//   const getAddress = async (
//     lat: number,
//     lng: number,
//   ) => {
//     try {
//       const response = await axios.get(
//         'https://nominatim.openstreetmap.org/reverse',
//         {
//           params: {
//             format: 'json',
//             lat,
//             lon: lng,
//           },

//           headers: {
//             'User-Agent': 'ReactNativeApp',
//           },
//         },
//       );

//       setAddress(response.data.display_name);
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   // MAP CLICK
//   const onMapPress = (e: any) => {
//     const coords = e.geometry.coordinates;

//     const lng = coords[0];
//     const lat = coords[1];

//     updateLocation(lat, lng);
//   };

//   // RETURN TO CURRENT LIVE LOCATION
//   const moveToCurrentLocation = () => {
//     updateLocation(
//       currentLocation.latitude,
//       currentLocation.longitude,
//     );
//   };

//   return (
//     <View style={styles.container}>
//       <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         onPress={onMapPress}
//       >
//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={15}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         {/* RED MARKER
//         <MapLibreGL.PointAnnotation
//           id="marker"
//           coordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//           draggable
//           onDragEnd={e => {
//             const coords = e.geometry.coordinates;

//             updateLocation(
//               coords[1],
//               coords[0],
//             );
//           }}
//         >
//           <View style={styles.pin} />
//         </MapLibreGL.PointAnnotation> */}

//                 {/* DRAGGABLE MARKER */}
//         <MapLibreGL.PointAnnotation
//           id="selectedLocation"
//           coordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//           draggable
//           onDragEnd={e => {
//             const coords = e.geometry.coordinates;

//             const lng = coords[0];
//             const lat = coords[1];

//             updateLocation(lat, lng);
//           }}
//         >
//           <View style={styles.markerContainer}>
//             <Text style={styles.markerText}>
//               📍
//             </Text>
//           </View>
//         </MapLibreGL.PointAnnotation>

//         {/* POLYGON */}
//         <MapLibreGL.ShapeSource
//           id="polygonSource"
//           shape={{
//             type: 'Feature',
//             properties: {},
//             geometry: {
//               type: 'Polygon',

//               coordinates: [[
//                 [88.36, 22.57],
//                 [88.37, 22.57],
//                 [88.37, 22.58],
//                 [88.36, 22.58],
//                 [88.36, 22.57],
//               ]],
//             },
//           }}
//         >
//           {/* FILL */}
//           <MapLibreGL.FillLayer
//             id="polygonFill"
//             style={{
//               fillColor: 'rgba(255,0,0,0.3)',
//             }}
//           />

//           {/* BORDER */}
//           <MapLibreGL.LineLayer
//             id="polygonBorder"
//             style={{
//               lineColor: 'red',
//               lineWidth: 3,
//             }}
//           />
//         </MapLibreGL.ShapeSource>
//       </MapLibreGL.MapView>

//       {/* CURRENT LOCATION BUTTON */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={moveToCurrentLocation}
//       >
//         <Icon
//           name="my-location"
//           size={28}
//           color="#000"
//         />
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View style={styles.card}>
//         <Text style={styles.title}>
//           Current Location
//         </Text>

//         {/* <Text style={styles.text}>
//           Latitude: {location.latitude}
//         </Text>

//         <Text style={styles.text}>
//           Longitude: {location.longitude}
//         </Text> */}

//         <Text style={styles.address}>
//           {address}
//         </Text>
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     flex: 1,
//   },

//   pin: {
//     width: 30,
//     height: 30,
//     borderRadius: 15,
//     backgroundColor: 'red',
//     borderWidth: 3,
//     borderColor: '#fff',
//   },
//  markerContainer: {
//     alignItems: 'center',
//     justifyContent: 'center',
//   },

//   markerText: {
//     fontSize: 35,
//   },
//   gpsButton: {
//     position: 'absolute',
//     right: 20,
//     bottom: 180,
//     backgroundColor: '#fff',
//     width: 55,
//     height: 55,
//     borderRadius: 28,
//     alignItems: 'center',
//     justifyContent: 'center',
//     elevation: 5,
//   },

//   card: {
//     position: 'absolute',
//     bottom: 20,
//     left: 20,
//     right: 20,
//     backgroundColor: '#fff',
//     padding: 16,
//     borderRadius: 12,
//     elevation: 5,
//   },

//   title: {
//     fontSize: 18,
//     fontWeight: 'bold',
//     marginBottom: 10,
//   },

//   text: {
//     fontSize: 15,
//     marginBottom: 5,
//   },

//   address: {
//     marginTop: 10,
//     color: '#333',
//     lineHeight: 20,
//   },
// });

//works in progress

// import React, {useEffect, useRef, useState} from 'react';

// import {
//   View,
//   StyleSheet,
//   Text,
//   PermissionsAndroid,
//   Platform,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// export default function MapScreen() {
//   const cameraRef = useRef<any>(null);

//   const [location, setLocation] = useState({
//     latitude: 22.5726,
//     longitude: 88.3639,
//   });

//   const [address, setAddress] = useState(
//     'Fetching address...',
//   );

//   useEffect(() => {
//     requestPermission();
//   }, []);

//   // LOCATION PERMISSION
//   const requestPermission = async () => {
//     if (Platform.OS === 'android') {
//       const granted = await PermissionsAndroid.request(
//         PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
//       );

//       if (
//         granted === PermissionsAndroid.RESULTS.GRANTED
//       ) {
//         getCurrentLocation();
//       }
//     } else {
//       getCurrentLocation();
//     }
//   };

//   // CURRENT LOCATION
//   const getCurrentLocation = () => {
//     Geolocation.getCurrentPosition(
//       position => {
//         const lat = position.coords.latitude;
//         const lng = position.coords.longitude;

//         updateLocation(lat, lng);
//       },

//       error => {
//         console.log(error);
//       },

//       {
//         enableHighAccuracy: true,
//       },
//     );
//   };

//   // UPDATE LOCATION
//   const updateLocation = async (
//     lat: number,
//     lng: number,
//   ) => {
//     setLocation({
//       latitude: lat,
//       longitude: lng,
//     });

//     cameraRef.current?.setCamera({
//       centerCoordinate: [lng, lat],
//       zoomLevel: 15,
//       animationDuration: 1000,
//     });

//     getAddress(lat, lng);
//   };

//   // GET ADDRESS
//   const getAddress = async (
//     lat: number,
//     lng: number,
//   ) => {
//     try {
//       const response = await axios.get(
//         'https://nominatim.openstreetmap.org/reverse',
//         {
//           params: {
//             format: 'json',
//             lat,
//             lon: lng,
//           },

//           headers: {
//             'User-Agent': 'ReactNativeApp',
//           },
//         },
//       );

//       setAddress(response.data.display_name);
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   // MAP CLICK
//   const onMapPress = async (e: any) => {
//     const coordinates = e.geometry.coordinates;

//     const lng = coordinates[0];
//     const lat = coordinates[1];

//     updateLocation(lat, lng);
//   };

//   return (
//     <View style={styles.container}>
//       <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         onPress={onMapPress}
//       >
//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={15}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         {/* DRAGGABLE RED MARKER */}
//         <MapLibreGL.PointAnnotation
//           id="marker"
//           coordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//           draggable
//           onDragEnd={e => {
//             const coords = e.geometry.coordinates;

//             const lng = coords[0];
//             const lat = coords[1];

//             updateLocation(lat, lng);
//           }}
//         >
//           <View style={styles.pinContainer}>
//             <View style={styles.pin} />
//           </View>
//         </MapLibreGL.PointAnnotation>

//         {/* POLYLINE */}
//         <MapLibreGL.ShapeSource
//           id="lineSource"
//          shape={{
//   type: 'Feature',

//   properties: {},

//   geometry: {
//     type: 'Polygon',

//     coordinates: [[
//       [88.36, 22.57],
//       [88.37, 22.57],
//       [88.37, 22.58],
//       [88.36, 22.58],
//       [88.36, 22.57],
//     ]],
//   },
// }}
//         >
//           <MapLibreGL.LineLayer
//             id="lineLayer"
//             style={{
//               lineColor: 'blue',
//               lineWidth: 4,
//             }}
//           />
//         </MapLibreGL.ShapeSource>

//         {/* POLYGON */}
//         <MapLibreGL.ShapeSource
//           id="polygonSource"
//           shape={{
//   type: 'Feature',

//   properties: {},

//   geometry: {
//     type: 'Polygon',

//     coordinates: [[
//       [88.36, 22.57],
//       [88.37, 22.57],
//       [88.37, 22.58],
//       [88.36, 22.58],
//       [88.36, 22.57],
//     ]],
//   },
// }}
//         >
//           <MapLibreGL.FillLayer
//             id="fillLayer"
//             style={{
//               fillColor: 'rgba(255,0,0,0.3)',
//             }}
//           />
//         </MapLibreGL.ShapeSource>
//       </MapLibreGL.MapView>

//       {/* BOTTOM CARD */}
//       <View style={styles.card}>
//         <Text style={styles.title}>
//           Selected Location
//         </Text>

//         <Text style={styles.text}>
//           Latitude: {location.latitude}
//         </Text>

//         <Text style={styles.text}>
//           Longitude: {location.longitude}
//         </Text>

//         <Text style={styles.address}>
//           {address}
//         </Text>
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     flex: 1,
//   },

//   pinContainer: {
//     alignItems: 'center',
//   },

//   pin: {
//     width: 30,
//     height: 30,
//     borderRadius: 15,
//     backgroundColor: 'red',
//     borderWidth: 3,
//     borderColor: '#fff',
//   },

//   card: {
//     position: 'absolute',
//     bottom: 20,
//     left: 20,
//     right: 20,
//     backgroundColor: '#fff',
//     padding: 16,
//     borderRadius: 12,
//     elevation: 5,
//   },

//   title: {
//     fontSize: 18,
//     fontWeight: 'bold',
//     marginBottom: 10,
//   },

//   text: {
//     fontSize: 15,
//     marginBottom: 5,
//   },

//   address: {
//     marginTop: 10,
//     color: '#333',
//   },
// });

// import React, {useEffect, useRef, useState} from 'react';

// import {
//   View,
//   StyleSheet,
//   PermissionsAndroid,
//   Platform,
//   Text,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// export default function MapScreen() {
//   const cameraRef = useRef<any>(null);

//   const [location, setLocation] = useState({
//     latitude: 22.5726,
//     longitude: 88.3639,
//   });

//   const [address, setAddress] = useState(
//     'Fetching address...',
//   );

//   useEffect(() => {
//     requestLocationPermission();
//   }, []);

//   // LOCATION PERMISSION
//   const requestLocationPermission = async () => {
//     try {
//       if (Platform.OS === 'android') {
//         const granted = await PermissionsAndroid.request(
//           PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
//         );

//         if (
//           granted === PermissionsAndroid.RESULTS.GRANTED
//         ) {
//           getCurrentLocation();
//         }
//       } else {
//         getCurrentLocation();
//       }
//     } catch (error) {
//       console.log('Permission Error:', error);
//     }
//   };

//   // GET CURRENT LOCATION
//   const getCurrentLocation = () => {
//     Geolocation.getCurrentPosition(
//       async position => {
//         const lat = position.coords.latitude;
//         const lng = position.coords.longitude;

//         console.log('LAT:', lat);
//         console.log('LNG:', lng);

//         setLocation({
//           latitude: lat,
//           longitude: lng,
//         });

//         // MOVE CAMERA
//         cameraRef.current?.setCamera({
//           centerCoordinate: [lng, lat],
//           zoomLevel: 15,
//           animationDuration: 2000,
//         });

//         // GET ADDRESS
//         getAddressFromCoordinates(lat, lng);
//       },

//       error => {
//         console.log('Location Error:', error);
//       },

//       {
//         enableHighAccuracy: true,
//         timeout: 15000,
//         maximumAge: 10000,
//         forceRequestLocation: true,
//         showLocationDialog: true,
//       },
//     );
//   };

//   // REVERSE GEOCODING
//   const getAddressFromCoordinates = async (
//     lat: number,
//     lng: number,
//   ) => {
//     try {
//       const response = await axios.get(
//         'https://nominatim.openstreetmap.org/reverse',
//         {
//           params: {
//             format: 'json',
//             lat: lat,
//             lon: lng,
//           },

//           headers: {
//             'User-Agent': 'ReactNativeApp',
//           },
//         },
//       );

//       console.log(
//         'ADDRESS RESPONSE:',
//         response.data,
//       );

//       if (response.data) {
//         setAddress(response.data.display_name);
//       }
//     } catch (error) {
//       console.log('Address Error:', error);

//       setAddress('Address not found');
//     }
//   };

//   return (
//     <View style={styles.container}>
//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         logoEnabled={false}
//         compassEnabled={true}
//       >
//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={15}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         {/* LOCATION MARKER */}
//         <MapLibreGL.PointAnnotation
//           id="currentLocation"
//           coordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         >
//           <View style={styles.markerContainer}>
//             <View style={styles.marker} />
//           </View>
//         </MapLibreGL.PointAnnotation>
//       </MapLibreGL.MapView>

//       {/* BOTTOM CARD */}
//       <View style={styles.bottomCard}>
//         <Text style={styles.title}>
//           Current Location
//         </Text>

//         <Text style={styles.text}>
//           Latitude: {location.latitude}
//         </Text>

//         <Text style={styles.text}>
//           Longitude: {location.longitude}
//         </Text>

//         <Text style={styles.address}>
//           Address: {address || 'Fetching address...'}
//         </Text>
//       </View>
//     </View>
//   );
// }

// // STYLES
// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     flex: 1,
//   },

//   markerContainer: {
//     alignItems: 'center',
//     justifyContent: 'center',
//   },

//   marker: {
//     width: 22,
//     height: 22,
//     borderRadius: 11,
//     backgroundColor: 'blue',
//     borderWidth: 3,
//     borderColor: '#fff',
//   },

//   bottomCard: {
//     position: 'absolute',
//     bottom: 20,
//     left: 20,
//     right: 20,
//     backgroundColor: '#fff',
//     borderRadius: 15,
//     padding: 16,
//     elevation: 5,
//   },

//   title: {
//     fontSize: 18,
//     fontWeight: 'bold',
//     marginBottom: 10,
//   },

//   text: {
//     fontSize: 15,
//     marginBottom: 5,
//     color: '#000',
//   },

//   address: {
//     marginTop: 10,
//     fontSize: 14,
//     color: '#333',
//     lineHeight: 20,
//   },
// });

// import React, {useEffect, useState, useRef} from 'react';

// import {
//   View,
//   StyleSheet,
//   PermissionsAndroid,
//   Platform,
//   Text,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import axios from 'axios';

// MapLibreGL.setAccessToken(null);

// export default function MapScreen() {
//  // const cameraRef = useRef<MapLibreGL.Camera>(null);
// const cameraRef = useRef<any>(null);
//   const [location, setLocation] = useState({
//     latitude: 22.5726,
//     longitude: 88.3639,
//   });

//   //const [address, setAddress] = useState('');
// const [address, setAddress] = useState('Loading address...');
//   useEffect(() => {
//     requestLocationPermission();
//   }, []);

//   const requestLocationPermission = async () => {
//     try {
//       if (Platform.OS === 'android') {
//         const granted = await PermissionsAndroid.request(
//           PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
//         );

//         if (granted === PermissionsAndroid.RESULTS.GRANTED) {
//           getCurrentLocation();
//         }
//       } else {
//         getCurrentLocation();
//       }
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   const getCurrentLocation = () => {
//     Geolocation.getCurrentPosition(
//       async position => {
//         const lat = position.coords.latitude;
//         const lng = position.coords.longitude;

//         setLocation({
//           latitude: lat,
//           longitude: lng,
//         });

//         cameraRef.current?.setCamera({
//           centerCoordinate: [lng, lat],
//           zoomLevel: 15,
//           animationDuration: 2000,
//         });

//         getAddressFromCoordinates(lat, lng);
//       },
//       error => {
//         console.log(error);
//       },
//       {
//         enableHighAccuracy: true,
//         timeout: 15000,
//         maximumAge: 10000,
//       },
//     );
//   };

//   const getAddressFromCoordinates = async (
//     lat: number,
//     lng: number,
//   ) => {
//     try {
//       const response = await axios.get(
//         `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
//       );

//       const data = response.data;

//       setAddress(data.display_name);
//     } catch (error) {
//       console.log('Address Error:', error);
//     }
//   };

//   return (
//     <View style={styles.container}>
//       <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         logoEnabled={false}
//       >
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={15}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         <MapLibreGL.PointAnnotation
//           id="currentLocation"
//           coordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         >
//           <View style={styles.marker} />
//         </MapLibreGL.PointAnnotation>
//       </MapLibreGL.MapView>

//       {/* Bottom Card */}
//       <View style={styles.bottomCard}>
//         <Text style={styles.title}>
//           Current Location
//         </Text>

//         <Text style={styles.text}>
//           Latitude: {location.latitude}
//         </Text>

//         <Text style={styles.text}>
//           Longitude: {location.longitude}
//         </Text>

//         {/* Address */}
//         {/* <Text style={styles.address}>{address}</Text> */}
// <Text style={styles.address}>
//   {address || 'Fetching address...'}
// </Text>
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     flex: 1,
//   },

//   marker: {
//     width: 22,
//     height: 22,
//     borderRadius: 11,
//     backgroundColor: 'blue',
//     borderWidth: 3,
//     borderColor: '#fff',
//   },

//   bottomCard: {
//     position: 'absolute',
//     bottom: 20,
//     left: 20,
//     right: 20,
//     backgroundColor: '#fff',
//     borderRadius: 15,
//     padding: 16,
//     elevation: 5,
//   },

//   title: {
//     fontSize: 18,
//     fontWeight: 'bold',
//     marginBottom: 10,
//   },

//   text: {
//     fontSize: 15,
//     marginBottom: 5,
//   },

//   address: {
//     marginTop: 10,
//     fontSize: 14,
//     color: '#333',
//   },
// });

// import React, {useEffect, useState, useRef} from 'react';

// import {
//   View,
//   StyleSheet,
//   PermissionsAndroid,
//   Platform,
//   Text,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// MapLibreGL.setAccessToken(null);

// export default function MapScreen() {
//   const cameraRef = useRef<MapLibreGL.Camera>(null);

//   const [location, setLocation] = useState({
//     latitude: 22.5726,
//     longitude: 88.3639,
//   });

//   useEffect(() => {
//     requestLocationPermission();
//   }, []);

//   const requestLocationPermission = async () => {
//     try {
//       if (Platform.OS === 'android') {
//         const granted = await PermissionsAndroid.request(
//           PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
//         );

//         if (granted === PermissionsAndroid.RESULTS.GRANTED) {
//           getCurrentLocation();
//         }
//       } else {
//         getCurrentLocation();
//       }
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   const getCurrentLocation = () => {
//     Geolocation.getCurrentPosition(
//       position => {
//         const lat = position.coords.latitude;
//         const lng = position.coords.longitude;

//         setLocation({
//           latitude: lat,
//           longitude: lng,
//         });

//         // Move camera to current location
//         cameraRef.current?.setCamera({
//           centerCoordinate: [lng, lat],
//           zoomLevel: 15,
//           animationDuration: 2000,
//         });
//       },
//       error => {
//         console.log('Location Error:', error);
//       },
//       {
//         enableHighAccuracy: true,
//         timeout: 15000,
//         maximumAge: 10000,
//         forceRequestLocation: true,
//         showLocationDialog: true,
//       },
//     );
//   };

//   return (
//     <View style={styles.container}>
//       <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         logoEnabled={false}
//         compassEnabled={true}
//       >
//         {/* Camera */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={15}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         {/* Current Location Marker */}
//         <MapLibreGL.PointAnnotation
//           id="currentLocation"
//           coordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         >
//           <View style={styles.markerContainer}>
//             <View style={styles.marker} />
//           </View>
//         </MapLibreGL.PointAnnotation>
//       </MapLibreGL.MapView>

//       {/* Bottom Card */}
//       <View style={styles.bottomCard}>
//         <Text style={styles.title}>
//           Current Location
//         </Text>

//         <Text style={styles.text}>
//           Latitude: {location.latitude}
//         </Text>

//         <Text style={styles.text}>
//           Longitude: {location.longitude}
//         </Text>
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     flex: 1,
//   },

//   markerContainer: {
//     alignItems: 'center',
//     justifyContent: 'center',
//   },

//   marker: {
//     width: 22,
//     height: 22,
//     borderRadius: 11,
//     backgroundColor: 'blue',
//     borderWidth: 3,
//     borderColor: '#fff',
//   },

//   bottomCard: {
//     position: 'absolute',
//     bottom: 20,
//     left: 20,
//     right: 20,
//     backgroundColor: '#fff',
//     padding: 16,
//     borderRadius: 12,
//     elevation: 5,
//   },

//   title: {
//     fontSize: 18,
//     fontWeight: 'bold',
//     marginBottom: 10,
//   },

//   text: {
//     fontSize: 15,
//     marginBottom: 5,
//   },
// });

// import React from 'react';

// import {
//   View,
//   StyleSheet,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// export default function MapScreen() {
//   return (
//     <View style={styles.container}>
//       <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//       >
//         <MapLibreGL.Camera
//           zoomLevel={14}
//           centerCoordinate={[88.3639, 22.5726]}
//         />

//         <MapLibreGL.PointAnnotation
//           id="currentLocation"
//           coordinate={[88.3639, 22.5726]}
//         >
//           <View style={styles.marker} />
//         </MapLibreGL.PointAnnotation>

//       </MapLibreGL.MapView>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     flex: 1,
//   },

//   marker: {
//     width: 20,
//     height: 20,
//     borderRadius: 10,
//     backgroundColor: 'red',
//     borderWidth: 2,
//     borderColor: '#fff',
//   },
// });

// import React, {useEffect, useState} from 'react';

// import {
//   View,
//   StyleSheet,
//   PermissionsAndroid,
//   Platform,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// const MapScreen = () => {

//   const [location, setLocation] = useState({
//     latitude: 22.8982,
//     longitude: 88.3740,
//   });

//   useEffect(() => {
//     requestLocationPermission();
//   }, []);

//   const requestLocationPermission = async () => {

//     if (Platform.OS === 'android') {

//       const granted = await PermissionsAndroid.request(
//         PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
//       );

//       if (granted === PermissionsAndroid.RESULTS.GRANTED) {
//         getCurrentLocation();
//       }

//     } else {
//       getCurrentLocation();
//     }
//   };

//   const getCurrentLocation = () => {

//     Geolocation.getCurrentPosition(
//       position => {

//         setLocation({
//           latitude: position.coords.latitude,
//           longitude: position.coords.longitude,
//         });

//       },
//       error => {
//         console.log('Location Error:', error);
//       },
//       {
//         enableHighAccuracy: true,
//         timeout: 15000,
//         maximumAge: 10000,
//       },
//     );
//   };

//   return (
//     <View style={styles.container}>

//       <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle="https://demotiles.maplibre.org/style.json"
//       >

//         <MapLibreGL.Camera
//           zoomLevel={15}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         <MapLibreGL.UserLocation visible={true} />

//         <MapLibreGL.MarkerView
//           coordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         >
//           <View style={styles.markerContainer}>
//             <View style={styles.marker} />
//           </View>
//         </MapLibreGL.MarkerView>

//       </MapLibreGL.MapView>

//     </View>
//   );
// };

// export default MapScreen;

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     flex: 1,
//   },

//   markerContainer: {
//     alignItems: 'center',
//     justifyContent: 'center',
//   },

//   marker: {
//     width: 20,
//     height: 20,
//     borderRadius: 10,
//     backgroundColor: 'red',
//     borderWidth: 2,
//     borderColor: '#fff',
//   },
// });

// import React, {useEffect, useState} from 'react';

// import {
//   View,
//   StyleSheet,
//   PermissionsAndroid,
//   Platform,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// const MapScreen = () => {

//   const [location, setLocation] = useState({
//     latitude: 22.8982,
//     longitude: 88.3740,
//   });

//   useEffect(() => {
//     requestLocationPermission();
//   }, []);

//   const requestLocationPermission = async () => {

//     if (Platform.OS === 'android') {

//       const granted = await PermissionsAndroid.request(
//         PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
//       );

//       if (granted === PermissionsAndroid.RESULTS.GRANTED) {
//         getCurrentLocation();
//       }

//     } else {
//       getCurrentLocation();
//     }
//   };

//   const getCurrentLocation = () => {

//     Geolocation.getCurrentPosition(
//       position => {

//         setLocation({
//           latitude: position.coords.latitude,
//           longitude: position.coords.longitude,
//         });

//       },
//       error => {
//         console.log(error);
//       },
//       {
//         enableHighAccuracy: true,
//         timeout: 15000,
//         maximumAge: 10000,
//       },
//     );
//   };

//   return (
//     <View style={styles.container}>

//       <MapLibreGL.MapView
//         style={styles.map}
//         mapStyle="https://demotiles.maplibre.org/style.json"
//       >

//         <MapLibreGL.Camera
//           zoomLevel={15}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         <MapLibreGL.PointAnnotation
//           id="currentLocation"
//           coordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//       </MapLibreGL.MapView>

//     </View>
//   );
// };

// export default MapScreen;

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     flex: 1,
//   },
// });

// import React, {useEffect, useState} from 'react';

// import {
//   View,
//   StyleSheet,
//   PermissionsAndroid,
//   Platform,
// } from 'react-native';

// import MapView, {
//   Marker,
//   UrlTile,
//   Region,
// } from 'react-native-maps';

// import Geolocation from 'react-native-geolocation-service';

// const OpenFreeMapScreen = () => {

//   const [region, setRegion] = useState<Region>({
//     latitude: 22.8982,
//     longitude: 88.3982,
//     latitudeDelta: 0.05,
//     longitudeDelta: 0.05,
//   });

//   useEffect(() => {
//     getCurrentLocation();
//   }, []);

//   const requestLocationPermission = async () => {

//     if (Platform.OS === 'android') {

//       const granted = await PermissionsAndroid.request(
//         PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
//       );

//       return granted === PermissionsAndroid.RESULTS.GRANTED;
//     }

//     return true;
//   };

//   const getCurrentLocation = async () => {

//     const hasPermission = await requestLocationPermission();

//     if (!hasPermission) {
//       return;
//     }

//     Geolocation.getCurrentPosition(
//       position => {

//         const {latitude, longitude} = position.coords;

//         setRegion({
//           latitude,
//           longitude,
//           latitudeDelta: 0.05,
//           longitudeDelta: 0.05,
//         });
//       },

//       error => {
//         console.log(error);
//       },

//       {
//         enableHighAccuracy: true,
//         timeout: 15000,
//         maximumAge: 10000,
//       },
//     );
//   };

//   return (
//     <View style={styles.container}>

//       <MapView
//         style={styles.map}
//         region={region}
//         showsUserLocation={true}
//       >

//         {/* OpenStreetMap Tile */}
//         <UrlTile
//           urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
//           maximumZ={19}
//         />

//         {/* Marker */}
//         <Marker
//           coordinate={{
//             latitude: region.latitude,
//             longitude: region.longitude,
//           }}
//           title="My Location"
//         />

//       </MapView>

//     </View>
//   );
// };

// export default OpenFreeMapScreen;

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     flex: 1,
//   },
// });

// // // MapScreen.tsx

// // import React from 'react';

// // import {
// //   View,
// //   StyleSheet,
// // } from 'react-native';

// // import MapView, {
// //   Marker,
// //   UrlTile,
// //   PROVIDER_DEFAULT,
// // } from 'react-native-maps';

// // const MapScreen = () => {
// //   return (
// //     <View style={styles.container}>
// //       <MapView
// //         provider={PROVIDER_DEFAULT}
// //         style={styles.map}
// //         initialRegion={{
// //           latitude: 22.6726,
// //           longitude: 88.3740,
// //           latitudeDelta: 0.05,
// //           longitudeDelta: 0.05,
// //         }}
// //       >
// //         {/* OPEN STREET MAP */}
// //         <UrlTile
// //           urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
// //           maximumZ={19}
// //           flipY={false}
// //         />

// //         {/* MARKER */}
// //         <Marker
// //           coordinate={{
// //             latitude: 22.6726,
// //             longitude: 88.3740,
// //           }}
// //           title="My Location"
// //           description="OpenStreetMap"
// //         />
// //       </MapView>
// //     </View>
// //   );
// // };

// // export default MapScreen;

// // const styles = StyleSheet.create({
// //   container: {
// //     flex: 1,
// //   },

// //   map: {
// //   width: '100%',
// //   height: '100%',
// // },
// // });
// import React from 'react';
// import {View, StyleSheet} from 'react-native';

// import MapView, {
//   Marker,
//   UrlTile,
// } from 'react-native-maps';

// const MapScreen = () => {
//   return (
//     <View style={styles.container}>
//       <MapView
//         style={styles.map}
//         initialRegion={{
//           latitude: 22.8982,
//           longitude: 88.3732,
//           latitudeDelta: 0.05,
//           longitudeDelta: 0.05,
//         }}>

//         {/* OpenStreetMap Tiles */}
//         <UrlTile
//           urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
//           maximumZ={19}
//           flipY={false}
//         />

//         {/* Marker */}
//         <Marker
//           coordinate={{
//             latitude: 22.8982,
//             longitude: 88.3732,
//           }}
//           title="My Location"
//           description="OpenStreetMap"
//         />
//       </MapView>
//     </View>
//   );
// };

// export default MapScreen;

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },
//   map: {
//     flex: 1,
//   },
// });

// // src/screens/MapScreen.tsx

// import React, {
//   useEffect,
//   useState,
// } from 'react';

// import {
//   View,
//   Text,
//   StyleSheet,
//   ActivityIndicator,
//   Alert,
// } from 'react-native';

// import MapView, {
//   Marker,
//   PROVIDER_GOOGLE,
//   Region,
// } from 'react-native-maps';

// import GlobalLocationPermission from '../GlobalContainer/GlobalLocationPermission';

// const MapViewScreen = ({route}: any) => {
//   // LOCATION STATE
//   const [location, setLocation] =
//     useState<Region | null>(null);

//   // ADDRESS STATE
//   const [address, setAddress] =
//     useState('');

//   // LOADING STATE
//   const [loading, setLoading] =
//     useState(true);

//   // =========================
//   // ON SCREEN LOAD
//   // =========================
//   useEffect(() => {
//     checkLocation();
//   }, [route?.params?.selectedLocation]);

//   // =========================
//   // CHECK ROUTE LOCATION
//   // =========================
//   const checkLocation = async () => {
//     try {
//       const selectedLocation = route?.params?.selectedLocation;

//       if (selectedLocation) {
//         const { latitude, longitude, address: selectedAddress } = selectedLocation;
//         const region = {
//           latitude,
//           longitude,
//           latitudeDelta: 0.01,
//           longitudeDelta: 0.01,
//         };

//         setLocation(region);
//         setAddress(
//           selectedAddress || `Latitude : ${latitude}\nLongitude : ${longitude}`,
//         );
//         setLoading(false);
//         return;
//       }

//       await requestLocationPermission();
//     } catch (error) {
//       console.log('MAP SCREEN ERROR => ', error);
//       Alert.alert('Map Error', 'Unable to load your location.');
//       setLoading(false);
//     }
//   };

//   // =========================
//   // LOCATION PERMISSION
//   // =========================
//   const requestLocationPermission = async () => {
//     try {
//       const permission = await GlobalLocationPermission.request();
//       console.log('PERMISSION => ', permission);

//       if (permission === 'granted') {
//         await getCurrentLocation();
//       } else {
//         Alert.alert('Permission Required', 'Location permission is needed to show the map.');
//         setLoading(false);
//       }
//     } catch (error) {
//       console.log('PERMISSION ERROR => ', error);
//       Alert.alert('Permission Error', 'Unable to request location permission.');
//       setLoading(false);
//     }
//   };

//   // =========================
//   // GET CURRENT LOCATION
//   // =========================
//   const getCurrentLocation = async () => {
//     try {
//       const position = await GlobalLocationPermission.getCurrentLocation();
//       const { latitude, longitude } = position.coords;

//       const region = {
//         latitude,
//         longitude,
//         latitudeDelta: 0.01,
//         longitudeDelta: 0.01,
//       };

//       setLocation(region);
//       setAddress(`Latitude : ${latitude}\nLongitude : ${longitude}`);
//     } catch (error) {
//       console.log('LOCATION ERROR => ', error);
//       Alert.alert('Location Error', 'Could not get current location.');
//     } finally {
//       setLoading(false);
//     }
//   };

//   // =========================
//   // LOADING SCREEN
//   // =========================
//   if (loading) {
//     return (
//       <View style={styles.loader}>
//         <ActivityIndicator
//           size="large"
//           color="blue"
//         />

//         <Text>
//           Loading Map...
//         </Text>
//       </View>
//     );
//   }

//   // =========================
//   // NO LOCATION FOUND
//   // =========================
//   if (!location) {
//     return (
//       <View style={styles.loader}>
//         <Text>
//           Location Not Found
//         </Text>
//       </View>
//     );
//   }

//   // =========================
//   // MAIN UI
//   // =========================
//   return (
//     <View style={styles.container}>
//       {/* <MapView
//         style={styles.map}
//         initialRegion={location}
//         showsUserLocation={true}
//         showsMyLocationButton={
//           true
//         }
//       >
//         <Marker
//           coordinate={{
//             latitude:
//               location.latitude,
//             longitude:
//               location.longitude,
//           }}
//           title="My Location"
//         />
//       </MapView> */}

//       <MapView
//         style={styles.map}
//         provider={PROVIDER_GOOGLE}
//         initialRegion={location}
//         showsUserLocation={true}
//         showsMyLocationButton={true}
//         loadingEnabled={true}
//       >
//         <Marker coordinate={location} title="Current Location" />
//       </MapView>

//       {/* BOTTOM CARD */}
//       <View style={styles.card}>
//         <Text style={styles.title}>
//           Captured Current
//           Location
//         </Text>

//         <Text style={styles.address}>
//           {address}
//         </Text>
//       </View>
//     </View>
//   );
// };

// export default MapViewScreen;

// // =========================
// // STYLES
// // =========================
// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     flex: 1,
//   },

//   loader: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   card: {
//     position: 'absolute',
//     bottom: 0,
//     width: '100%',
//     backgroundColor: '#fff',
//     padding: 20,
//     borderTopLeftRadius: 25,
//     borderTopRightRadius: 25,
//     elevation: 10,
//   },

//   title: {
//     fontSize: 18,
//     fontWeight: 'bold',
//     marginBottom: 10,
//   },

//   address: {
//     fontSize: 15,
//     color: '#444',
//     lineHeight: 22,
//   },
// });

// const MapScreen = ({route}: any) => {
//   const [location, setLocation] =
//     useState<Region | null>(null);

//   const [address, setAddress] = useState('');

//   useEffect(() => {
//     // Check if a location was passed from SearchBar
//     if (route?.params?.selectedLocation) {
//       const {latitude, longitude, address: selectedAddress} = route.params.selectedLocation;
//       const region = {
//         latitude,
//         longitude,
//         latitudeDelta: 0.01,
//         longitudeDelta: 0.01,
//       };
//       setLocation(region);
//       setAddress(selectedAddress || `Latitude : ${latitude}\nLongitude : ${longitude}`);
//     } else {
//       requestLocationPermission();
//     }
//   }, [route?.params?.selectedLocation]);

//   const requestLocationPermission = async () => {
//     try {
//       const permission = await GlobalLocationPermission.request();

//       if (permission === 'granted') {
//         getCurrentLocation();
//       }
//     } catch (error) {
//       console.error('Permission request error:', error);
//     }
//   };

//   const getCurrentLocation = () => {
//     Geolocation.getCurrentPosition(
//       position => {
//         const {latitude, longitude} =
//           position.coords;

//         const region = {
//           latitude: latitude,
//           longitude: longitude,
//           latitudeDelta: 0.01,
//           longitudeDelta: 0.01,
//         };

//         setLocation(region);

//         setAddress(
//           `Latitude : ${latitude}
// Longitude : ${longitude}`,
//         );
//       },

//       error => {
//         console.log(error);
//       },

//       {
//         enableHighAccuracy: true,
//         timeout: 15000,
//         maximumAge: 10000,
//       },
//     );
//   };

//   return (
//     <View style={styles.container}>
//       {location && (
//         <MapView
//           style={styles.map}
//           initialRegion={location}
//           showsUserLocation={true}>
//           <Marker coordinate={location} />
//         </MapView>
//       )}

//       {/* BOTTOM CARD */}
//       <View style={styles.card}>
//         <Text style={styles.title}>
//           Captured Current Location
//         </Text>

//         <Text style={styles.address}>
//           {address}
//         </Text>
//       </View>
//     </View>
//   );
// };

// export default MapScreen;

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     flex: 1,
//   },

//   card: {
//     position: 'absolute',
//     bottom: 0,
//     width: '100%',
//     backgroundColor: '#fff',
//     padding: 20,
//     borderTopLeftRadius: 25,
//     borderTopRightRadius: 25,
//     elevation: 10,
//   },

//   title: {
//     fontSize: 18,
//     fontWeight: 'bold',
//     marginBottom: 10,
//   },

//   address: {
//     fontSize: 15,
//     color: '#444',
//     lineHeight: 22,
//   },
// });
