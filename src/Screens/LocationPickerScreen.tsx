// LocationPickerScreen.tsx

import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  FlatList,
  PermissionsAndroid,
  Platform,
  Dimensions,
  StatusBar,
} from 'react-native';

import {
  useNavigation,
} from '@react-navigation/native';

import MapLibreGL from '@maplibre/maplibre-react-native';

import Geolocation from 'react-native-geolocation-service';

import Icon from 'react-native-vector-icons/Ionicons';

const {width, height} =
  Dimensions.get('window');

const LocationPickerScreen = () => {
  const navigation =
    useNavigation<any>();

  const cameraRef =
    useRef<any>(null);

  const mapRef =
    useRef<any>(null);

  /* ---------------- GPS FOLLOW ---------------- */

  const [
    isManualMove,
    setIsManualMove,
  ] = useState(false);

  /* ---------------- CAMERA MOVING ---------------- */

  const [
    isCameraMoving,
    setIsCameraMoving,
  ] = useState(false);

  /* ---------------- DELIVERY LOCATION ---------------- */

  const [location, setLocation] =
    useState({
      latitude: 22.5726,
      longitude: 88.3639,
    });

  /* ---------------- LIVE CURRENT LOCATION ---------------- */

  const [
    liveLocation,
    setLiveLocation,
  ] = useState({
    latitude: 22.5726,
    longitude: 88.3639,
  });

  /* ---------------- DELIVERY ADDRESS ---------------- */

  const [address, setAddress] =
    useState(
      'Loading delivery address...',
    );

  const [
    deliveryPlaceName,
    setDeliveryPlaceName,
  ] = useState(
    'Delivery location',
  );

  /* ---------------- LIVE ADDRESS ---------------- */

  const [
    liveAddress,
    setLiveAddress,
  ] = useState(
    'Loading live current location...',
  );

  const [
    livePlaceName,
    setLivePlaceName,
  ] = useState(
    'Live current location',
  );

  /* ---------------- SEARCH ---------------- */

  const [
    searchText,
    setSearchText,
  ] = useState('');

  const [
    searchResults,
    setSearchResults,
  ] = useState<any[]>([]);

  /* ---------------- LOCATION PERMISSION ---------------- */

  const requestPermission =
    async () => {
      if (
        Platform.OS ===
        'android'
      ) {
        const granted =
          await PermissionsAndroid.request(
            PermissionsAndroid
              .PERMISSIONS
              .ACCESS_FINE_LOCATION,
          );

        return (
          granted ===
          PermissionsAndroid
            .RESULTS.GRANTED
        );
      }

      return true;
    };

  const extractPlaceName = (
    data: any,
    fallback: string,
  ) => {
    if (!data) {
      return fallback;
    }

    return (
      data?.name ||
      data?.address?.road ||
      data?.address?.neighbourhood ||
      data?.address?.suburb ||
      data?.address?.village ||
      data?.address?.town ||
      data?.address?.city ||
      data?.address?.state ||
      data?.address?.country ||
      fallback
    );
  };

  /* ---------------- GET DELIVERY ADDRESS ---------------- */

  const getAddress =
    async (
      latitude: number,
      longitude: number,
    ) => {
      try {
        const response =
          await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
          );

        const data: any =
          await response.json();

        const displayName =
          data?.display_name ||
          extractPlaceName(
            data,
            'Delivery location',
          );

        setAddress(
          displayName,
        );
        setDeliveryPlaceName(
          extractPlaceName(
            data,
            'Delivery location',
          ),
        );
      } catch (error) {
        console.log(error);
      }
    };

  /* ---------------- GET LIVE ADDRESS ---------------- */

  const getLiveAddress =
    async (
      latitude: number,
      longitude: number,
    ) => {
      try {
        const response =
          await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
          );

        const data: any =
          await response.json();

        const displayName =
          data?.display_name ||
          extractPlaceName(
            data,
            'Live location',
          );

        setLiveAddress(
          displayName,
        );
        setLivePlaceName(
          extractPlaceName(
            data,
            'Live location',
          ),
        );
      } catch (error) {
        console.log(error);
      }
    };

  /* ---------------- INITIAL CURRENT LOCATION ---------------- */

  const getCurrentLocation =
    async () => {
      const granted =
        await requestPermission();

      if (!granted) {
        return;
      }

      Geolocation.getCurrentPosition(
        position => {
          const latitude =
            position.coords
              .latitude;

          const longitude =
            position.coords
              .longitude;

          /* LIVE BLUE DOT */
          setLiveLocation({
            latitude,
            longitude,
          });

          /* INITIAL DELIVERY LOCATION */
          setLocation(prev => {
            if (
              prev.latitude ===
                22.5726 &&
              prev.longitude ===
                88.3639
            ) {
              return {
                latitude,
                longitude,
              };
            }

            return prev;
          });

          /* LIVE ADDRESS */
          getLiveAddress(
            latitude,
            longitude,
          );

          /* DELIVERY ADDRESS */
          getAddress(
            latitude,
            longitude,
          );

          /* CAMERA */
          cameraRef.current?.setCamera(
            {
              centerCoordinate:
                [
                  longitude,
                  latitude,
                ],
              zoomLevel: 16,
              animationDuration: 1200,
            },
          );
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

  /* ---------------- LIVE GPS WATCH ---------------- */

  useEffect(() => {
    getCurrentLocation();

    const watchId =
      Geolocation.watchPosition(
        position => {
          const latitude =
            position.coords
              .latitude;

          const longitude =
            position.coords
              .longitude;

          /* LIVE BLUE DOT */
          setLiveLocation({
            latitude,
            longitude,
          });

          /* ONLY CAMERA FOLLOW */
          if (!isManualMove) {
            cameraRef.current?.setCamera(
              {
                centerCoordinate:
                  [
                    longitude,
                    latitude,
                  ],
                zoomLevel: 16,
                animationDuration: 1000,
              },
            );
          }
        },
        error => {
          console.log(error);
        },
        {
          enableHighAccuracy: true,
          distanceFilter: 2,
          interval: 2000,
          fastestInterval: 1000,
        },
      );

    return () => {
      Geolocation.clearWatch(
        watchId,
      );
    };
  }, []);

  useEffect(() => {
    if (
      liveLocation.latitude &&
      liveLocation.longitude
    ) {
      setLiveAddress(
        'Loading live current location...',
      );
      setLivePlaceName(
        'Live current location',
      );
      getLiveAddress(
        liveLocation.latitude,
        liveLocation.longitude,
      );
    }
  }, [liveLocation]);

  /* ---------------- SEARCH PLACE ---------------- */

  const searchPlace =
    async (text: string) => {
      setSearchText(text);

      if (text.length < 2) {
        setSearchResults([]);
        return;
      }

      try {
        const response =
          await fetch(
            `https://photon.komoot.io/api/?q=${text}&limit=8`,
          );

        const data: any =
          await response.json();

        setSearchResults(
          data.features || [],
        );
      } catch (error) {
        console.log(error);
      }
    };

  /* ---------------- SELECT SEARCH PLACE ---------------- */

  const selectPlace = (
    item: any,
  ) => {
    setIsManualMove(
      true,
    );

    const latitude =
      item.geometry
        .coordinates[1];

    const longitude =
      item.geometry
        .coordinates[0];

    const placeName =
      item.properties.name ||
      item.properties.street ||
      item.properties.city ||
      item.properties.state ||
      item.properties.country ||
      'Selected place';

    const city =
      item.properties.city ||
      '';

    const state =
      item.properties
        .state || '';

    const country =
      item.properties
        .country || '';

    const fullAddress = `${placeName}, ${city}, ${state}, ${country}`;

    /* DELIVERY LOCATION */
    setLocation({
      latitude,
      longitude,
    });

    /* DELIVERY ADDRESS */
    setAddress(
      fullAddress,
    );

    setDeliveryPlaceName(
      placeName,
    );

    setSearchResults([]);

    setSearchText('');

    cameraRef.current?.setCamera(
      {
        centerCoordinate: [
          longitude,
          latitude,
        ],
        zoomLevel: 16,
        animationDuration: 1200,
      },
    );
  };

  /* ---------------- GPS BUTTON ---------------- */

  const moveToCurrentLocation =
    () => {
      /* ENABLE GPS FOLLOW */
      setIsManualMove(
        false,
      );

      /* DELIVERY LOCATION SHOULD MATCH LIVE LOCATION */
      setLocation(
        liveLocation,
      );
      setAddress(
        liveAddress,
      );
      setDeliveryPlaceName(
        livePlaceName,
      );

      if (
        liveLocation.latitude &&
        liveLocation.longitude
      ) {
        getAddress(
          liveLocation.latitude,
          liveLocation.longitude,
        );
      }

      /* CAMERA MOVE */
      cameraRef.current?.setCamera(
        {
          centerCoordinate:
            [
              liveLocation.longitude,
              liveLocation.latitude,
            ],
          zoomLevel: 16,
          animationDuration: 1200,
        },
      );
    };

  /* ---------------- MAP IDLE ---------------- */

  const onMapIdle =
    async () => {
      try {
        /* USER DRAG */
        setIsManualMove(
          true,
        );

        const center =
          await mapRef.current?.getCenter();

        if (!center) {
          return;
        }

        const longitude =
          center[0];

        const latitude =
          center[1];

        /* DELIVERY LOCATION */
        setLocation({
          latitude,
          longitude,
        });

        /* DELIVERY ADDRESS */
        setAddress(
          'Loading delivery address...',
        );
        setDeliveryPlaceName(
          'Delivery location',
        );
        setSearchResults([]);

        getAddress(
          latitude,
          longitude,
        );
      } catch (error) {
        console.log(error);
      }
    };

  /* ---------------- CREATE LIVE CIRCLE ---------------- */

  const createCircle = (
    center: number[],
    radiusInKm: number,
    points: number = 64,
  ) => {
    const coords:
      number[][] = [];

    for (
      let i = 0;
      i < points;
      i++
    ) {
      const angle =
        (i * 360) /
        points;

      const dx =
        radiusInKm *
        Math.cos(
          (angle *
            Math.PI) /
            180,
        );

      const dy =
        radiusInKm *
        Math.sin(
          (angle *
            Math.PI) /
            180,
        );

      coords.push([
        center[0] +
          dx / 111.32,
        center[1] +
          dy / 111.32,
      ]);
    }

    coords.push(
      coords[0],
    );

    return coords;
  };

  /* ---------------- LIVE GPS CIRCLE ---------------- */

  const circlePolygon =
    useMemo(() => {
      return {
        type: 'Feature' as const,
        properties: {},
        geometry: {
          type: 'Polygon' as const,
          coordinates: [
            createCircle(
              [
                liveLocation.longitude,
                liveLocation.latitude,
              ],
              0.05,
            ),
          ],
        },
      };
    }, [liveLocation]);

  return (
    <SafeAreaView
      style={
        styles.container
      }>
      <StatusBar
        backgroundColor="#fff"
        barStyle="dark-content"
      />

      {/* MAP */}
      <MapLibreGL.MapView
        ref={mapRef}
        style={styles.map}
        compassEnabled={
          false
        }
        rotateEnabled={
          false
        }
        logoEnabled={
          false
        }
        attributionEnabled={
          false
        }
        mapStyle="https://tiles.openfreemap.org/styles/liberty"
        onRegionWillChange={() => {
          setIsCameraMoving(
            true,
          );
        }}
        onRegionDidChange={() => {
          setIsCameraMoving(
            false,
          );

          onMapIdle();
        }}>

        {/* CAMERA */}
        <MapLibreGL.Camera
          ref={cameraRef}
          zoomLevel={16}
          centerCoordinate={[
            location.longitude,
            location.latitude,
          ]}
        />

        {/* LIVE BLUE CIRCLE */}
        <MapLibreGL.ShapeSource
          id="liveCircleSource"
          shape={circlePolygon}>
          <MapLibreGL.FillLayer
            id="liveCircleFill"
            style={{
              fillColor:
                'rgba(0,122,255,0.15)',
              fillOutlineColor:
                'rgba(0,122,255,0.35)',
            }}
          />
        </MapLibreGL.ShapeSource>

        {/* LIVE BLUE DOT */}
        <MapLibreGL.MarkerView
          id="liveLocation"
          coordinate={[
            liveLocation.longitude,
            liveLocation.latitude,
          ]}>
          <View
            style={[
              styles.liveMarkerOuter,
              {
                transform: [
                  {
                    scale:
                      isCameraMoving
                        ? 0.9
                        : 1,
                  },
                ],
              },
            ]}>
            <View
              style={
                styles.liveMarkerInner
              }
            />
          </View>
        </MapLibreGL.MarkerView>
      </MapLibreGL.MapView>

      {/* TOP SEARCH */}
      <View
        style={
          styles.topContainer
        }>
        <TouchableOpacity
          style={
            styles.backButton
          }
          onPress={() =>
            navigation.goBack()
          }>
          <Icon
            name="arrow-back"
            size={24}
            color="#000"
          />
        </TouchableOpacity>

        <View
          style={
            styles.searchBox
          }>
          <Icon
            name="search"
            size={22}
            color="#777"
          />

          <TextInput
            value={
              searchText
            }
            onChangeText={
              searchPlace
            }
            placeholder="Search area or address"
            placeholderTextColor="#777"
            style={
              styles.input
            }
          />
        </View>
      </View>

      {/* SEARCH RESULTS */}
      {searchResults.length >
        0 && (
        <View
          style={
            styles.resultContainer
          }>
          <FlatList
            data={
              searchResults
            }
            keyboardShouldPersistTaps="handled"
            keyExtractor={(
              item,
              index,
            ) =>
              index.toString()
            }
            renderItem={({
              item,
            }) => (
              <TouchableOpacity
                style={
                  styles.resultItem
                }
                onPress={() =>
                  selectPlace(
                    item,
                  )
                }>
                <Icon
                  name="location"
                  size={20}
                  color="#ff6600"
                />

                <Text
                  numberOfLines={
                    2
                  }
                  style={
                    styles.resultText
                  }>
                  {
                    item
                      .properties
                      ?.name
                  }
                  ,
                  {
                    item
                      .properties
                      ?.city
                  }
                </Text>
              </TouchableOpacity>
            )}
          />
        </View>
      )}

      {/* CENTER DELIVERY PIN */}
      <View
        pointerEvents="none"
        style={
          styles.centerPinContainer
        }>
        <View style={styles.pin}>
          <View
            style={
              styles.pinInner
            }
          />
        </View>
      </View>

      {/* GPS BUTTON */}
      <TouchableOpacity
        style={
          styles.gpsButton
        }
        onPress={
          moveToCurrentLocation
        }>
        <Icon
          name="locate"
          size={24}
          color="#ff6600"
        />
      </TouchableOpacity>

      {/* BOTTOM CARD */}
      <View
        style={
          styles.bottomCard
        }>

        <Text
          style={
            styles.title
          }>
          Place the pin at exact
          delivery location
        </Text>

        {/* LIVE CURRENT LOCATION */}
        <View
          style={[
            styles.locationRow,
            {
              marginBottom: 20,
            },
          ]}>
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor:
                  '#007AFF',
              },
            ]}>
            <Icon
              name="locate"
              size={18}
              color="#fff"
            />
          </View>

          <View style={{flex: 1}}>
            <Text
              style={
                styles.areaTitle
              }>
              Live Current
              Location
            </Text>

            <Text
              style={
                styles.placeName
              }>
              {livePlaceName}
            </Text>

            <Text
              style={
                styles.address
              }>
              {liveAddress}
            </Text>

            <Text
              style={
                styles.coordinates
              }>
              {`Lat: ${liveLocation.latitude.toFixed(6)}, Lon: ${liveLocation.longitude.toFixed(6)}`}
            </Text>
          </View>
        </View>

        {/* DELIVERY LOCATION */}
        <View
          style={
            styles.locationRow
          }>
          <View
            style={
              styles.iconBox
            }>
            <Icon
              name="location"
              size={18}
              color="#fff"
            />
          </View>

          <View style={{flex: 1}}>
            <Text
              style={
                styles.areaTitle
              }>
              Delivery
              Address
            </Text>

            <Text
              style={
                styles.placeName
              }>
              {deliveryPlaceName}
            </Text>

            <Text
              style={
                styles.address
              }>
              {address}
            </Text>

            <Text
              style={
                styles.coordinates
              }>
              {`Lat: ${location.latitude.toFixed(6)}, Lon: ${location.longitude.toFixed(6)}`}
            </Text>
          </View>
        </View>

        {/* CONFIRM BUTTON */}
        <TouchableOpacity
          style={
            styles.confirmButton
          }>
          <Text
            style={
              styles.confirmText
            }>
            Confirm &
            Proceed
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default
  LocationPickerScreen;

/* ---------------- STYLES ---------------- */

const styles =
  StyleSheet.create({
    container: {
      flex: 1,
    },

    map: {
      width,
      height,
    },

    topContainer: {
      position:
        'absolute',
      top: 15,
      left: 15,
      right: 15,
      flexDirection:
        'row',
      alignItems:
        'center',
    },

    backButton: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor:
        '#fff',
      justifyContent:
        'center',
      alignItems:
        'center',
      marginRight: 12,
      elevation: 5,
    },

    searchBox: {
      flex: 1,
      height: 56,
      borderRadius: 18,
      backgroundColor:
        '#fff',
      flexDirection:
        'row',
      alignItems:
        'center',
      paddingHorizontal: 15,
      elevation: 5,
    },

    input: {
      flex: 1,
      marginLeft: 10,
      color: '#000',
      fontSize: 16,
    },

    resultContainer: {
      position:
        'absolute',
      top: 85,
      left: 15,
      right: 15,
      maxHeight: 300,
      backgroundColor:
        '#fff',
      borderRadius: 18,
      elevation: 10,
    },

    resultItem: {
      flexDirection:
        'row',
      alignItems:
        'center',
      padding: 14,
      borderBottomWidth:
        0.5,
      borderColor:
        '#ddd',
    },

    resultText: {
      flex: 1,
      marginLeft: 12,
      color: '#000',
    },

    centerPinContainer: {
      position:
        'absolute',
      top: '38%',
      alignSelf:
        'center',
    },

    pin: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor:
        '#ff5a00',
      justifyContent:
        'center',
      alignItems:
        'center',
      elevation: 10,
    },

    pinInner: {
      width: 16,
      height: 16,
      borderRadius: 8,
      backgroundColor:
        '#fff',
    },

    gpsButton: {
      position:
        'absolute',
      right: 18,
      bottom: 320,
      width: 58,
      height: 58,
      borderRadius: 29,
      backgroundColor:
        '#fff',
      justifyContent:
        'center',
      alignItems:
        'center',
      elevation: 10,
    },

    bottomCard: {
      position:
        'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor:
        '#fff',
      borderTopLeftRadius: 30,
      borderTopRightRadius: 30,
      padding: 22,
    },

    title: {
      fontSize: 16,
      color: '#666',
      marginBottom: 18,
    },

    locationRow: {
      flexDirection:
        'row',
      alignItems:
        'flex-start',
    },

    iconBox: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor:
        '#ff6600',
      justifyContent:
        'center',
      alignItems:
        'center',
      marginRight: 14,
    },

    areaTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: '#000',
      marginBottom: 8,
    },

    address: {
      fontSize: 14,
      color: '#666',
      lineHeight: 22,
      flexWrap: 'wrap',
    },

    placeName: {
      fontSize: 15,
      color: '#333',
      fontWeight: '600',
      marginBottom: 6,
    },

    coordinates: {
      fontSize: 13,
      color: '#999',
      marginTop: 5,
    },

    confirmButton: {
      marginTop: 25,
      height: 58,
      borderRadius: 16,
      backgroundColor:
        '#ff6600',
      justifyContent:
        'center',
      alignItems:
        'center',
    },

    confirmText: {
      color: '#fff',
      fontSize: 20,
      fontWeight: '700',
    },

    liveMarkerOuter: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor:
        'rgba(0,122,255,0.20)',
      justifyContent:
        'center',
      alignItems:
        'center',
      borderWidth: 2,
      borderColor:
        'rgba(0,122,255,0.35)',
    },

    liveMarkerInner: {
      width: 16,
      height: 16,
      borderRadius: 8,
      backgroundColor:
        '#007AFF',
      borderWidth: 3,
      borderColor: '#fff',
    },
  });




























// // LocationPickerScreen.tsx

// import React, {
//   useEffect,
//   useMemo,
//   useRef,
//   useState,
// } from 'react';

// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   SafeAreaView,
//   TextInput,
//   FlatList,
//   PermissionsAndroid,
//   Platform,
//   Dimensions,
//   StatusBar,
// } from 'react-native';

// import {
//   useNavigation,
// } from '@react-navigation/native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import Icon from 'react-native-vector-icons/Ionicons';

// const {width, height} =
//   Dimensions.get('window');

// const LocationPickerScreen = () => {
//   const navigation =
//     useNavigation<any>();

//   const cameraRef =
//     useRef<any>(null);

//   const mapRef =
//     useRef<any>(null);

//   /* ---------------- MANUAL MOVE ---------------- */

//   const [
//     isManualMove,
//     setIsManualMove,
//   ] = useState(false);

//   /* ---------------- CAMERA MOVING ---------------- */

//   const [
//     isCameraMoving,
//     setIsCameraMoving,
//   ] = useState(false);

//   /* ---------------- CENTER PIN LOCATION ---------------- */

//   const [location, setLocation] =
//     useState({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   /* ---------------- LIVE GPS LOCATION ---------------- */

//   const [
//     liveLocation,
//     setLiveLocation,
//   ] = useState({
//     latitude: 22.5726,
//     longitude: 88.3639,
//   });

//   /* ---------------- DELIVERY ADDRESS ---------------- */

//   const [address, setAddress] =
//     useState(
//       'Loading delivery address...',
//     );

//   /* ---------------- LIVE CURRENT ADDRESS ---------------- */

//   const [
//     liveAddress,
//     setLiveAddress,
//   ] = useState(
//     'Loading live current location...',
//   );

//   /* ---------------- SEARCH ---------------- */

//   const [
//     searchText,
//     setSearchText,
//   ] = useState('');

//   const [
//     searchResults,
//     setSearchResults,
//   ] = useState<any[]>([]);

//   /* ---------------- LOCATION PERMISSION ---------------- */

//   const requestPermission =
//     async () => {
//       if (
//         Platform.OS ===
//         'android'
//       ) {
//         const granted =
//           await PermissionsAndroid.request(
//             PermissionsAndroid
//               .PERMISSIONS
//               .ACCESS_FINE_LOCATION,
//           );

//         return (
//           granted ===
//           PermissionsAndroid
//             .RESULTS.GRANTED
//         );
//       }

//       return true;
//     };

//   /* ---------------- GET DELIVERY ADDRESS ---------------- */

//   const getAddress =
//     async (
//       latitude: number,
//       longitude: number,
//     ) => {
//       try {
//         const response =
//           await fetch(
//             `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
//           );

//         const data: any =
//           await response.json();

//         if (
//           data?.display_name
//         ) {
//           setAddress(
//             data.display_name,
//           );
//         }
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* ---------------- GET LIVE ADDRESS ---------------- */

//   const getLiveAddress =
//     async (
//       latitude: number,
//       longitude: number,
//     ) => {
//       try {
//         const response =
//           await fetch(
//             `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
//           );

//         const data: any =
//           await response.json();

//         if (
//           data?.display_name
//         ) {
//           setLiveAddress(
//             data.display_name,
//           );
//         }
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* ---------------- CURRENT LOCATION ---------------- */

//   const getCurrentLocation =
//     async () => {
//       const granted =
//         await requestPermission();

//       if (!granted) {
//         return;
//       }

//       Geolocation.getCurrentPosition(
//         position => {
//           const latitude =
//             position.coords
//               .latitude;

//           const longitude =
//             position.coords
//               .longitude;

//           /* LIVE BLUE DOT */
//           setLiveLocation({
//             latitude,
//             longitude,
//           });

//           /* CENTER PIN */
//           setLocation({
//             latitude,
//             longitude,
//           });

//           /* LIVE ADDRESS */
//           getLiveAddress(
//             latitude,
//             longitude,
//           );

//           /* DELIVERY ADDRESS */
//           getAddress(
//             latitude,
//             longitude,
//           );

//           /* CAMERA */
//           cameraRef.current?.setCamera(
//             {
//               centerCoordinate:
//                 [
//                   longitude,
//                   latitude,
//                 ],
//               zoomLevel: 16,
//               animationDuration: 1200,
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

//   /* ---------------- LIVE LOCATION WATCH ---------------- */

//   useEffect(() => {
//     getCurrentLocation();

//     const watchId =
//       Geolocation.watchPosition(
//         position => {
//           const latitude =
//             position.coords.latitude;

//           const longitude =
//             position.coords.longitude;

//           /* LIVE BLUE DOT ALWAYS UPDATE */
//           setLiveLocation({
//             latitude,
//             longitude,
//           });

//           /* LIVE ADDRESS UPDATE */
//           getLiveAddress(
//             latitude,
//             longitude,
//           );

//           /* ONLY FOLLOW GPS */
//           if (!isManualMove) {
//             setLocation({
//               latitude,
//               longitude,
//             });

//             getAddress(
//               latitude,
//               longitude,
//             );

//             cameraRef.current?.setCamera(
//               {
//                 centerCoordinate:
//                   [
//                     longitude,
//                     latitude,
//                   ],
//                 zoomLevel: 16,
//                 animationDuration: 1000,
//               },
//             );
//           }
//         },
//         error => {
//           console.log(error);
//         },
//         {
//           enableHighAccuracy: true,
//           distanceFilter: 2,
//           interval: 2000,
//           fastestInterval: 1000,
//         },
//       );

//     return () => {
//       Geolocation.clearWatch(
//         watchId,
//       );
//     };
//   }, [isManualMove]);

//   /* ---------------- SEARCH PLACE ---------------- */

//   const searchPlace =
//     async (text: string) => {
//       setSearchText(text);

//       if (text.length < 2) {
//         setSearchResults([]);
//         return;
//       }

//       try {
//         const response =
//           await fetch(
//             `https://photon.komoot.io/api/?q=${text}&limit=8`,
//           );

//         const data: any =
//           await response.json();

//         setSearchResults(
//           data.features || [],
//         );
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* ---------------- SELECT SEARCH PLACE ---------------- */

//   const selectPlace = (
//     item: any,
//   ) => {
//     setIsManualMove(
//       true,
//     );

//     const latitude =
//       item.geometry
//         .coordinates[1];

//     const longitude =
//       item.geometry
//         .coordinates[0];

//     const placeName =
//       item.properties.name ||
//       '';

//     const city =
//       item.properties.city ||
//       '';

//     const state =
//       item.properties
//         .state || '';

//     const country =
//       item.properties
//         .country || '';

//     const fullAddress = `${placeName}, ${city}, ${state}, ${country}`;

//     setLocation({
//       latitude,
//       longitude,
//     });

//     setAddress(
//       fullAddress,
//     );

//     setSearchResults([]);

//     setSearchText('');

//     cameraRef.current?.setCamera(
//       {
//         centerCoordinate: [
//           longitude,
//           latitude,
//         ],
//         zoomLevel: 16,
//         animationDuration: 1200,
//       },
//     );
//   };

//   /* ---------------- GPS BUTTON ---------------- */

//   const moveToCurrentLocation =
//     () => {
//       /* ENABLE LIVE GPS */
//       setIsManualMove(
//         false,
//       );

//       /* CENTER PIN BACK */
//       setLocation({
//         latitude:
//           liveLocation.latitude,
//         longitude:
//           liveLocation.longitude,
//       });

//       /* DELIVERY ADDRESS */
//       getAddress(
//         liveLocation.latitude,
//         liveLocation.longitude,
//       );

//       /* CAMERA MOVE */
//       cameraRef.current?.setCamera(
//         {
//           centerCoordinate:
//             [
//               liveLocation.longitude,
//               liveLocation.latitude,
//             ],
//           zoomLevel: 16,
//           animationDuration: 1200,
//         },
//       );
//     };

//   /* ---------------- MAP DRAG ---------------- */

//   const onMapIdle =
//     async () => {
//       try {
//         /* USER DRAGGING */
//         setIsManualMove(
//           true,
//         );

//         const center =
//           await mapRef.current?.getCenter();

//         if (!center) {
//           return;
//         }

//         const longitude =
//           center[0];

//         const latitude =
//           center[1];

//         /* CENTER PIN */
//         setLocation({
//           latitude,
//           longitude,
//         });

//         /* DELIVERY ADDRESS */
//         getAddress(
//           latitude,
//           longitude,
//         );
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* ---------------- CREATE CIRCLE ---------------- */

//   const createCircle = (
//     center: number[],
//     radiusInKm: number,
//     points: number = 64,
//   ) => {
//     const coords:
//       number[][] = [];

//     for (
//       let i = 0;
//       i < points;
//       i++
//     ) {
//       const angle =
//         (i * 360) /
//         points;

//       const dx =
//         radiusInKm *
//         Math.cos(
//           (angle *
//             Math.PI) /
//             180,
//         );

//       const dy =
//         radiusInKm *
//         Math.sin(
//           (angle *
//             Math.PI) /
//             180,
//         );

//       coords.push([
//         center[0] +
//           dx / 111.32,
//         center[1] +
//           dy / 111.32,
//       ]);
//     }

//     coords.push(
//       coords[0],
//     );

//     return coords;
//   };

//   /* ---------------- LIVE CIRCLE ---------------- */

//   const circlePolygon =
//     useMemo(() => {
//       return {
//         type: 'Feature',
//         properties: {},
//         geometry: {
//           type: 'Polygon',
//           coordinates: [
//             createCircle(
//               [
//                 liveLocation.longitude,
//                 liveLocation.latitude,
//               ],
//               0.08,
//             ),
//           ],
//         },
//       };
//     }, [liveLocation]);

//   return (
//     <SafeAreaView
//       style={
//         styles.container
//       }>
//       <StatusBar
//         backgroundColor="#fff"
//         barStyle="dark-content"
//       />

//       {/* MAP */}
//       <MapLibreGL.MapView
//         ref={mapRef}
//         style={styles.map}
//         compassEnabled={
//           false
//         }
//         rotateEnabled={
//           false
//         }
//         logoEnabled={
//           false
//         }
//         attributionEnabled={
//           false
//         }
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         onRegionWillChange={() => {
//           setIsCameraMoving(
//             true,
//           );
//         }}
//         onRegionDidChange={() => {
//           setIsCameraMoving(
//             false,
//           );

//           onMapIdle();
//         }}>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={16}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         {/* LIVE BLUE DOT */}
//         <MapLibreGL.MarkerView
//           id="liveLocation"
//           coordinate={[
//             liveLocation.longitude,
//             liveLocation.latitude,
//           ]}>
//           <View
//             style={[
//               styles.liveMarkerOuter,
//               {
//                 transform: [
//                   {
//                     scale:
//                       isCameraMoving
//                         ? 0.9
//                         : 1,
//                   },
//                 ],
//               },
//             ]}>
//             <View
//               style={
//                 styles.liveMarkerInner
//               }
//             />
//           </View>
//         </MapLibreGL.MarkerView>
//       </MapLibreGL.MapView>

//       {/* TOP SEARCH */}
//       <View
//         style={
//           styles.topContainer
//         }>
//         <TouchableOpacity
//           style={
//             styles.backButton
//           }
//           onPress={() =>
//             navigation.goBack()
//           }>
//           <Icon
//             name="arrow-back"
//             size={24}
//             color="#000"
//           />
//         </TouchableOpacity>

//         <View
//           style={
//             styles.searchBox
//           }>
//           <Icon
//             name="search"
//             size={22}
//             color="#777"
//           />

//           <TextInput
//             value={
//               searchText
//             }
//             onChangeText={
//               searchPlace
//             }
//             placeholder="Search area or address"
//             placeholderTextColor="#777"
//             style={
//               styles.input
//             }
//           />
//         </View>
//       </View>

//       {/* SEARCH RESULTS */}
//       {searchResults.length >
//         0 && (
//         <View
//           style={
//             styles.resultContainer
//           }>
//           <FlatList
//             data={
//               searchResults
//             }
//             keyboardShouldPersistTaps="handled"
//             keyExtractor={(
//               item,
//               index,
//             ) =>
//               index.toString()
//             }
//             renderItem={({
//               item,
//             }) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectPlace(
//                     item,
//                   )
//                 }>
//                 <Icon
//                   name="location"
//                   size={20}
//                   color="#ff6600"
//                 />

//                 <Text
//                   numberOfLines={
//                     2
//                   }
//                   style={
//                     styles.resultText
//                   }>
//                   {
//                     item
//                       .properties
//                       ?.name
//                   }
//                   ,
//                   {
//                     item
//                       .properties
//                       ?.city
//                   }
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         </View>
//       )}

//       {/* CENTER PIN */}
//       <View
//         pointerEvents="none"
//         style={
//           styles.centerPinContainer
//         }>
//         <View style={styles.pin}>
//           <View
//             style={
//               styles.pinInner
//             }
//           />
//         </View>
//       </View>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={
//           styles.gpsButton
//         }
//         onPress={
//           moveToCurrentLocation
//         }>
//         <Icon
//           name="locate"
//           size={24}
//           color="#ff6600"
//         />
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View
//         style={
//           styles.bottomCard
//         }>
//         <Text
//           style={
//             styles.title
//           }>
//           Place the pin at
//           exact delivery
//           location
//         </Text>

//         {/* LIVE LOCATION */}
//         <View
//           style={[
//             styles.locationRow,
//             {
//               marginBottom: 20,
//             },
//           ]}>
//           <View
//             style={[
//               styles.iconBox,
//               {
//                 backgroundColor:
//                   '#007AFF',
//               },
//             ]}>
//             <Icon
//               name="locate"
//               size={18}
//               color="#fff"
//             />
//           </View>

//           <View style={{flex: 1}}>
//             <Text
//               style={
//                 styles.areaTitle
//               }>
//               Live Current
//               Location
//             </Text>

//             <Text
//               style={
//                 styles.address
//               }>
//               {liveAddress}
//             </Text>
//           </View>
//         </View>

//         {/* DELIVERY LOCATION */}
//         <View
//           style={
//             styles.locationRow
//           }>
//           <View
//             style={
//               styles.iconBox
//             }>
//             <Icon
//               name="location"
//               size={18}
//               color="#fff"
//             />
//           </View>

//           <View style={{flex: 1}}>
//             <Text
//               style={
//                 styles.areaTitle
//               }>
//               Delivery
//               Address
//             </Text>

//             <Text
//               style={
//                 styles.address
//               }>
//               {address}
//             </Text>
//           </View>
//         </View>

//         {/* CONFIRM BUTTON */}
//         <TouchableOpacity
//           style={
//             styles.confirmButton
//           }>
//           <Text
//             style={
//               styles.confirmText
//             }>
//             Confirm &
//             Proceed
//           </Text>
//         </TouchableOpacity>
//       </View>
//     </SafeAreaView>
//   );
// };

// export default
//   LocationPickerScreen;

// /* ---------------- STYLES ---------------- */

// const styles =
//   StyleSheet.create({
//     container: {
//       flex: 1,
//     },

//     map: {
//       width,
//       height,
//     },

//     topContainer: {
//       position:
//         'absolute',
//       top: 15,
//       left: 15,
//       right: 15,
//       flexDirection:
//         'row',
//       alignItems:
//         'center',
//     },

//     backButton: {
//       width: 52,
//       height: 52,
//       borderRadius: 26,
//       backgroundColor:
//         '#fff',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//       marginRight: 12,
//       elevation: 5,
//     },

//     searchBox: {
//       flex: 1,
//       height: 56,
//       borderRadius: 18,
//       backgroundColor:
//         '#fff',
//       flexDirection:
//         'row',
//       alignItems:
//         'center',
//       paddingHorizontal: 15,
//       elevation: 5,
//     },

//     input: {
//       flex: 1,
//       marginLeft: 10,
//       color: '#000',
//       fontSize: 16,
//     },

//     resultContainer: {
//       position:
//         'absolute',
//       top: 85,
//       left: 15,
//       right: 15,
//       maxHeight: 300,
//       backgroundColor:
//         '#fff',
//       borderRadius: 18,
//       elevation: 10,
//     },

//     resultItem: {
//       flexDirection:
//         'row',
//       alignItems:
//         'center',
//       padding: 14,
//       borderBottomWidth:
//         0.5,
//       borderColor:
//         '#ddd',
//     },

//     resultText: {
//       flex: 1,
//       marginLeft: 12,
//       color: '#000',
//     },

//     centerPinContainer: {
//       position:
//         'absolute',
//       top: '38%',
//       alignSelf:
//         'center',
//     },

//     pin: {
//       width: 52,
//       height: 52,
//       borderRadius: 26,
//       backgroundColor:
//         '#ff5a00',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//       elevation: 10,
//     },

//     pinInner: {
//       width: 16,
//       height: 16,
//       borderRadius: 8,
//       backgroundColor:
//         '#fff',
//     },

//     gpsButton: {
//       position:
//         'absolute',
//       right: 18,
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
//       elevation: 10,
//     },

//     bottomCard: {
//       position:
//         'absolute',
//       bottom: 0,
//       left: 0,
//       right: 0,
//       backgroundColor:
//         '#fff',
//       borderTopLeftRadius: 30,
//       borderTopRightRadius: 30,
//       padding: 22,
//     },

//     title: {
//       fontSize: 16,
//       color: '#666',
//       marginBottom: 18,
//     },

//     locationRow: {
//       flexDirection:
//         'row',
//       alignItems:
//         'flex-start',
//     },

//     iconBox: {
//       width: 40,
//       height: 40,
//       borderRadius: 20,
//       backgroundColor:
//         '#ff6600',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//       marginRight: 14,
//     },

//     areaTitle: {
//       fontSize: 18,
//       fontWeight: '700',
//       color: '#000',
//       marginBottom: 8,
//     },

//     address: {
//       fontSize: 14,
//       color: '#666',
//       lineHeight: 22,
//       flexWrap: 'wrap',
//     },

//     confirmButton: {
//       marginTop: 25,
//       height: 58,
//       borderRadius: 16,
//       backgroundColor:
//         '#ff6600',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//     },

//     confirmText: {
//       color: '#fff',
//       fontSize: 20,
//       fontWeight: '700',
//     },

//     liveMarkerOuter: {
//       width: 40,
//       height: 40,
//       borderRadius: 20,
//       backgroundColor:
//         'rgba(0,122,255,0.20)',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//       borderWidth: 2,
//       borderColor:
//         'rgba(0,122,255,0.35)',
//     },

//     liveMarkerInner: {
//       width: 16,
//       height: 16,
//       borderRadius: 8,
//       backgroundColor:
//         '#007AFF',
//       borderWidth: 3,
//       borderColor: '#fff',
//     },
//   });





























// // LocationPickerScreen.tsx

// import React, {
//   useEffect,
//   useMemo,
//   useRef,
//   useState,
// } from 'react';

// import {
//   View,
//   Text,
//  StyleSheet,
//   TouchableOpacity,
//   SafeAreaView,
//   TextInput,
//   FlatList,
//   PermissionsAndroid,
//   Platform,
//   Dimensions,
//   StatusBar,
// } from 'react-native';

// import {
//   useNavigation,
// } from '@react-navigation/native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import Icon from 'react-native-vector-icons/Ionicons';

// const {width, height} =
//   Dimensions.get('window');

// const LocationPickerScreen = () => {
//   const navigation =
//     useNavigation<any>();

//   const cameraRef =
//     useRef<any>(null);

//   const mapRef =
//     useRef<any>(null);

//   /* ---------------- MANUAL MOVE ---------------- */

//   const [
//     isManualMove,
//     setIsManualMove,
//   ] = useState(false);

//   /* ---------------- CENTER PIN LOCATION ---------------- */

//   const [location, setLocation] =
//     useState({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   /* ---------------- LIVE GPS LOCATION ---------------- */

//   const [
//     liveLocation,
//     setLiveLocation,
//   ] = useState({
//     latitude: 22.5726,
//     longitude: 88.3639,
//   });

//   /* ---------------- DELIVERY ADDRESS ---------------- */

//   const [address, setAddress] =
//     useState(
//       'Loading delivery address...',
//     );

//   /* ---------------- LIVE CURRENT ADDRESS ---------------- */

//   const [
//     liveAddress,
//     setLiveAddress,
//   ] = useState(
//     'Loading live current location...',
//   );

//   /* ---------------- SEARCH ---------------- */

//   const [
//     searchText,
//     setSearchText,
//   ] = useState('');

//   const [
//     searchResults,
//     setSearchResults,
//   ] = useState<any[]>([]);

//   /* ---------------- LOCATION PERMISSION ---------------- */

//   const requestPermission =
//     async () => {
//       if (
//         Platform.OS ===
//         'android'
//       ) {
//         const granted =
//           await PermissionsAndroid.request(
//             PermissionsAndroid
//               .PERMISSIONS
//               .ACCESS_FINE_LOCATION,
//           );

//         return (
//           granted ===
//           PermissionsAndroid
//             .RESULTS.GRANTED
//         );
//       }

//       return true;
//     };

//   /* ---------------- GET DELIVERY ADDRESS ---------------- */

//   const getAddress =
//     async (
//       latitude: number,
//       longitude: number,
//     ) => {
//       try {
//         const response =
//           await fetch(
//             `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
//           );

//         const data: any =
//           await response.json();

//         if (
//           data?.display_name
//         ) {
//           setAddress(
//             data.display_name,
//           );
//         }
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* ---------------- GET LIVE ADDRESS ---------------- */

//   const getLiveAddress =
//     async (
//       latitude: number,
//       longitude: number,
//     ) => {
//       try {
//         const response =
//           await fetch(
//             `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
//           );

//         const data: any =
//           await response.json();

//         if (
//           data?.display_name
//         ) {
//           setLiveAddress(
//             data.display_name,
//           );
//         }
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* ---------------- CURRENT LOCATION ---------------- */

//   const getCurrentLocation =
//     async () => {
//       const granted =
//         await requestPermission();

//       if (!granted) {
//         return;
//       }

//       Geolocation.getCurrentPosition(
//         position => {
//           const latitude =
//             position.coords
//               .latitude;

//           const longitude =
//             position.coords
//               .longitude;

//           /* LIVE BLUE DOT */
//           setLiveLocation({
//             latitude,
//             longitude,
//           });

//           /* CENTER PIN */
//           setLocation({
//             latitude,
//             longitude,
//           });

//           /* LIVE ADDRESS */
//           getLiveAddress(
//             latitude,
//             longitude,
//           );

//           /* DELIVERY ADDRESS */
//           getAddress(
//             latitude,
//             longitude,
//           );

//           /* CAMERA */
//           cameraRef.current?.setCamera(
//             {
//               centerCoordinate:
//                 [
//                   longitude,
//                   latitude,
//                 ],
//               zoomLevel: 16,
//               animationDuration: 1200,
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

//   /* ---------------- LIVE LOCATION WATCH ---------------- */

//   useEffect(() => {
//     getCurrentLocation();

//     const watchId =
//       Geolocation.watchPosition(
//         position => {
//           /* STOP GPS AUTO UPDATE */
//           if (
//             isManualMove
//           ) {
//             return;
//           }

//           const latitude =
//             position.coords
//               .latitude;

//           const longitude =
//             position.coords
//               .longitude;

//           /* LIVE BLUE DOT */
//           setLiveLocation({
//             latitude,
//             longitude,
//           });

//           /* CENTER PIN */
//           setLocation({
//             latitude,
//             longitude,
//           });

//           /* LIVE ADDRESS */
//           getLiveAddress(
//             latitude,
//             longitude,
//           );

//           /* DELIVERY ADDRESS */
//           getAddress(
//             latitude,
//             longitude,
//           );

//           /* CAMERA FOLLOW */
//           cameraRef.current?.setCamera(
//             {
//               centerCoordinate:
//                 [
//                   longitude,
//                   latitude,
//                 ],
//               zoomLevel: 12,
//               animationDuration: 1000,
//             },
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
//       Geolocation.clearWatch(
//         watchId,
//       );
//     };
//   }, [isManualMove]);

//   /* ---------------- SEARCH PLACE ---------------- */

//   const searchPlace =
//     async (text: string) => {
//       setSearchText(text);

//       if (text.length < 2) {
//         setSearchResults([]);
//         return;
//       }

//       try {
//         const response =
//           await fetch(
//             `https://photon.komoot.io/api/?q=${text}&limit=8`,
//           );

//         const data: any =
//           await response.json();

//         setSearchResults(
//           data.features || [],
//         );
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* ---------------- SELECT SEARCH PLACE ---------------- */

//   const selectPlace = (
//     item: any,
//   ) => {
//     setIsManualMove(
//       true,
//     );

//     const latitude =
//       item.geometry
//         .coordinates[1];

//     const longitude =
//       item.geometry
//         .coordinates[0];

//     const placeName =
//       item.properties.name ||
//       '';

//     const city =
//       item.properties.city ||
//       '';

//     const state =
//       item.properties
//         .state || '';

//     const country =
//       item.properties
//         .country || '';

//     const fullAddress = `${placeName}, ${city}, ${state}, ${country}`;

//     setLocation({
//       latitude,
//       longitude,
//     });

//     setAddress(
//       fullAddress,
//     );

//     setSearchResults([]);

//     setSearchText('');

//     cameraRef.current?.setCamera(
//       {
//         centerCoordinate: [
//           longitude,
//           latitude,
//         ],
//         zoomLevel: 16,
//         animationDuration: 1200,
//       },
//     );
//   };

//   /* ---------------- GPS BUTTON ---------------- */

//   const moveToCurrentLocation =
//     () => {
//       /* ENABLE GPS TRACK */
//       setIsManualMove(
//         false,
//       );

//       cameraRef.current?.setCamera(
//         {
//           centerCoordinate:
//             [
//               liveLocation.longitude,
//               liveLocation.latitude,
//             ],
//           zoomLevel: 16,
//           animationDuration: 1200,
//         },
//       );

//       setLocation(
//         liveLocation,
//       );

//       getAddress(
//         liveLocation.latitude,
//         liveLocation.longitude,
//       );
//     };

//   /* ---------------- MAP DRAG ---------------- */

//   const onMapIdle =
//     async () => {
//       try {
//         /* USER DRAG MAP */
//         setIsManualMove(
//           true,
//         );

//         const center: number[] =
//           await mapRef.current?.getCenter();

//         if (!center) {
//           return;
//         }

//         const longitude =
//           center[0];

//         const latitude =
//           center[1];

//         /* UPDATE CENTER PIN */
//         setLocation({
//           latitude,
//           longitude,
//         });

//         /* UPDATE DELIVERY ADDRESS */
//         getAddress(
//           latitude,
//           longitude,
//         );
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* ---------------- CREATE CIRCLE ---------------- */

//   const createCircle = (
//     center: number[],
//     radiusInKm: number,
//     points: number = 64,
//   ) => {
//     const coords:
//       number[][] = [];

//     for (
//       let i = 0;
//       i < points;
//       i++
//     ) {
//       const angle =
//         (i * 360) /
//         points;

//       const dx =
//         radiusInKm *
//         Math.cos(
//           (angle *
//             Math.PI) /
//             180,
//         );

//       const dy =
//         radiusInKm *
//         Math.sin(
//           (angle *
//             Math.PI) /
//             180,
//         );

//       coords.push([
//         center[0] +
//           dx / 111.32,
//         center[1] +
//           dy / 111.32,
//       ]);
//     }

//     coords.push(
//       coords[0],
//     );

//     return coords;
//   };

//   /* ---------------- LIVE CIRCLE ---------------- */

//   const circlePolygon =
//     useMemo(() => {
//       return {
//         type: 'Feature',
//         properties: {},
//         geometry: {
//           type: 'Polygon',
//           coordinates: [
//             createCircle(
//               [
//                 liveLocation.longitude,
//                 liveLocation.latitude,
//               ],
//               0.08,
//             ),
//           ],
//         },
//       };
//     }, [liveLocation]);

//   return (
//     <SafeAreaView
//       style={
//         styles.container
//       }>
//       <StatusBar
//         backgroundColor="#fff"
//         barStyle="dark-content"
//       />

//       {/* MAP */}
//       <MapLibreGL.MapView
//         ref={mapRef}
//         style={styles.map}
//         compassEnabled={
//           false
//         }
//         rotateEnabled={
//           false
//         }
//         logoEnabled={
//           false
//         }
//         attributionEnabled={
//           false
//         }
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         onRegionDidChange={
//           onMapIdle
//         }>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={16}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         {/* LIVE BLUE DOT */}
//         <MapLibreGL.MarkerView
//           id="liveLocation"
//           coordinate={[
//             liveLocation.longitude,
//             liveLocation.latitude,
//           ]}>
//           <View
//             style={
//               styles.liveMarkerOuter
//             }>
//             <View
//               style={
//                 styles.liveMarkerInner
//               }
//             />
//           </View>
//         </MapLibreGL.MarkerView>
//       </MapLibreGL.MapView>

//       {/* TOP SEARCH */}
//       <View
//         style={
//           styles.topContainer
//         }>
//         <TouchableOpacity
//           style={
//             styles.backButton
//           }
//           onPress={() =>
//             navigation.goBack()
//           }>
//           <Icon
//             name="arrow-back"
//             size={24}
//             color="#000"
//           />
//         </TouchableOpacity>

//         <View
//           style={
//             styles.searchBox
//           }>
//           <Icon
//             name="search"
//             size={22}
//             color="#777"
//           />

//           <TextInput
//             value={
//               searchText
//             }
//             onChangeText={
//               searchPlace
//             }
//             placeholder="Search area or address"
//             placeholderTextColor="#777"
//             style={
//               styles.input
//             }
//           />
//         </View>
//       </View>

//       {/* SEARCH RESULTS */}
//       {searchResults.length >
//         0 && (
//         <View
//           style={
//             styles.resultContainer
//           }>
//           <FlatList
//             data={
//               searchResults
//             }
//             keyboardShouldPersistTaps="handled"
//             keyExtractor={(
//               item,
//               index,
//             ) =>
//               index.toString()
//             }
//             renderItem={({
//               item,
//             }) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectPlace(
//                     item,
//                   )
//                 }>
//                 <Icon
//                   name="location"
//                   size={20}
//                   color="#ff6600"
//                 />

//                 <Text
//                   numberOfLines={
//                     2
//                   }
//                   style={
//                     styles.resultText
//                   }>
//                   {
//                     item
//                       .properties
//                       ?.name
//                   }
//                   ,
//                   {
//                     item
//                       .properties
//                       ?.city
//                   }
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         </View>
//       )}

//       {/* CENTER PIN */}
//       <View
//         pointerEvents="none"
//         style={
//           styles.centerPinContainer
//         }>
//         <View style={styles.pin}>
//           <View
//             style={
//               styles.pinInner
//             }
//           />
//         </View>
//       </View>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={
//           styles.gpsButton
//         }
//         onPress={
//           moveToCurrentLocation
//         }>
//         <Icon
//           name="locate"
//           size={24}
//           color="#ff6600"
//         />
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View
//         style={
//           styles.bottomCard
//         }>
//         <Text
//           style={
//             styles.title
//           }>
//           Place the pin at
//           exact delivery
//           location
//         </Text>

//         {/* LIVE LOCATION */}
//         <View
//           style={[
//             styles.locationRow,
//             {
//               marginBottom: 20,
//             },
//           ]}>
//           <View
//             style={[
//               styles.iconBox,
//               {
//                 backgroundColor:
//                   '#007AFF',
//               },
//             ]}>
//             <Icon
//               name="locate"
//               size={18}
//               color="#fff"
//             />
//           </View>

//           <View style={{flex: 1}}>
//             <Text
//               style={
//                 styles.areaTitle
//               }>
//               Live Current
//               Location
//             </Text>

//             <Text
//               style={
//                 styles.address
//               }>
//               {liveAddress}
//             </Text>
//           </View>
//         </View>

//         {/* DELIVERY LOCATION */}
//         <View
//           style={
//             styles.locationRow
//           }>
//           <View
//             style={
//               styles.iconBox
//             }>
//             <Icon
//               name="location"
//               size={18}
//               color="#fff"
//             />
//           </View>

//           <View style={{flex: 1}}>
//             <Text
//               style={
//                 styles.areaTitle
//               }>
//               Delivery
//               Address
//             </Text>

//             <Text
//               style={
//                 styles.address
//               }>
//               {address}
//             </Text>
//           </View>
//         </View>

//         {/* CONFIRM BUTTON */}
//         <TouchableOpacity
//           style={
//             styles.confirmButton
//           }>
//           <Text
//             style={
//               styles.confirmText
//             }>
//             Confirm &
//             Proceed
//           </Text>
//         </TouchableOpacity>
//       </View>
//     </SafeAreaView>
//   );
// };

// export default
//   LocationPickerScreen;

// /* ---------------- STYLES ---------------- */

// const styles =
//   StyleSheet.create({
//     container: {
//       flex: 1,
//     },

//     map: {
//       width,
//       height,
//     },

//     topContainer: {
//       position:
//         'absolute',
//       top: 15,
//       left: 15,
//       right: 15,
//       flexDirection:
//         'row',
//       alignItems:
//         'center',
//     },

//     backButton: {
//       width: 52,
//       height: 52,
//       borderRadius: 26,
//       backgroundColor:
//         '#fff',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//       marginRight: 12,
//       elevation: 5,
//     },

//     searchBox: {
//       flex: 1,
//       height: 56,
//       borderRadius: 18,
//       backgroundColor:
//         '#fff',
//       flexDirection:
//         'row',
//       alignItems:
//         'center',
//       paddingHorizontal: 15,
//       elevation: 5,
//     },

//     input: {
//       flex: 1,
//       marginLeft: 10,
//       color: '#000',
//       fontSize: 16,
//     },

//     resultContainer: {
//       position:
//         'absolute',
//       top: 85,
//       left: 15,
//       right: 15,
//       maxHeight: 300,
//       backgroundColor:
//         '#fff',
//       borderRadius: 18,
//       elevation: 10,
//     },

//     resultItem: {
//       flexDirection:
//         'row',
//       alignItems:
//         'center',
//       padding: 14,
//       borderBottomWidth:
//         0.5,
//       borderColor:
//         '#ddd',
//     },

//     resultText: {
//       flex: 1,
//       marginLeft: 12,
//       color: '#000',
//     },

//     centerPinContainer: {
//       position:
//         'absolute',
//       top: '38%',
//       alignSelf:
//         'center',
//     },

//     pin: {
//       width: 52,
//       height: 52,
//       borderRadius: 26,
//       backgroundColor:
//         '#ff5a00',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//       elevation: 10,
//     },

//     pinInner: {
//       width: 16,
//       height: 16,
//       borderRadius: 8,
//       backgroundColor:
//         '#fff',
//     },

//     gpsButton: {
//       position:
//         'absolute',
//       right: 18,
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
//       elevation: 10,
//     },

//     bottomCard: {
//       position:
//         'absolute',
//       bottom: 0,
//       left: 0,
//       right: 0,
//       backgroundColor:
//         '#fff',
//       borderTopLeftRadius: 30,
//       borderTopRightRadius: 30,
//       padding: 22,
//     },

//     title: {
//       fontSize: 16,
//       color: '#666',
//       marginBottom: 18,
//     },

//     locationRow: {
//       flexDirection:
//         'row',
//       alignItems:
//         'flex-start',
//     },

//     iconBox: {
//       width: 40,
//       height: 40,
//       borderRadius: 20,
//       backgroundColor:
//         '#ff6600',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//       marginRight: 14,
//     },

//     areaTitle: {
//       fontSize: 18,
//       fontWeight: '700',
//       color: '#000',
//       marginBottom: 8,
//     },

//     address: {
//       fontSize: 14,
//       color: '#666',
//       lineHeight: 22,
//       flexWrap: 'wrap',
//     },

//     confirmButton: {
//       marginTop: 25,
//       height: 58,
//       borderRadius: 16,
//       backgroundColor:
//         '#ff6600',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//     },

//     confirmText: {
//       color: '#fff',
//       fontSize: 20,
//       fontWeight: '700',
//     },

//     liveMarkerOuter: {
//       width: 40,
//       height: 40,
//       borderRadius: 20,
//       backgroundColor:
//         'rgba(0,122,255,0.20)',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//     },

//     liveMarkerInner: {
//       width: 16,
//       height: 16,
//       borderRadius: 8,
//       backgroundColor:
//         '#007AFF',
//     },
//   });


















// // LocationPickerScreen.tsx

// import React, {
//   useEffect,
//   useMemo,
//   useRef,
//   useState,
// } from 'react';

// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   SafeAreaView,
//   TextInput,
//   FlatList,
//   PermissionsAndroid,
//   Platform,
//   Dimensions,
//   StatusBar,
// } from 'react-native';

// import {
//   useNavigation,
// } from '@react-navigation/native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import Icon from 'react-native-vector-icons/Ionicons';

// const {width, height} =
//   Dimensions.get('window');

// const LocationPickerScreen = () => {
//   const navigation =
//     useNavigation<any>();

//   const cameraRef =
//     useRef<any>(null);

//   const mapRef =
//     useRef<any>(null);

//   /* ---------------- CENTER PIN LOCATION ---------------- */

//   const [location, setLocation] =
//     useState({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   /* ---------------- LIVE GPS LOCATION ---------------- */

//   const [
//     liveLocation,
//     setLiveLocation,
//   ] = useState({
//     latitude: 22.5726,
//     longitude: 88.3639,
//   });

//   /* ---------------- DELIVERY ADDRESS ---------------- */

//   const [address, setAddress] =
//     useState(
//       'Loading delivery address...',
//     );

//   /* ---------------- LIVE CURRENT ADDRESS ---------------- */

//   const [
//     liveAddress,
//     setLiveAddress,
//   ] = useState(
//     'Loading live current location...',
//   );

//   /* ---------------- SEARCH ---------------- */

//   const [
//     searchText,
//     setSearchText,
//   ] = useState('');

//   const [
//     searchResults,
//     setSearchResults,
//   ] = useState<any[]>([]);

//   /* ---------------- LOCATION PERMISSION ---------------- */

//   const requestPermission =
//     async () => {
//       if (
//         Platform.OS ===
//         'android'
//       ) {
//         const granted =
//           await PermissionsAndroid.request(
//             PermissionsAndroid
//               .PERMISSIONS
//               .ACCESS_FINE_LOCATION,
//           );

//         return (
//           granted ===
//           PermissionsAndroid
//             .RESULTS.GRANTED
//         );
//       }

//       return true;
//     };

//   /* ---------------- GET DELIVERY ADDRESS ---------------- */

//   const getAddress =
//     async (
//       latitude: number,
//       longitude: number,
//     ) => {
//       try {
//         const response =
//           await fetch(
//             `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
//           );

//         const data: any =
//           await response.json();

//         if (
//           data?.display_name
//         ) {
//           setAddress(
//             data.display_name,
//           );
//         }
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* ---------------- GET LIVE ADDRESS ---------------- */

//   const getLiveAddress =
//     async (
//       latitude: number,
//       longitude: number,
//     ) => {
//       try {
//         const response =
//           await fetch(
//             `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
//           );

//         const data: any =
//           await response.json();

//         if (
//           data?.display_name
//         ) {
//           setLiveAddress(
//             data.display_name,
//           );
//         }
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* ---------------- CURRENT LOCATION ---------------- */

//   const getCurrentLocation =
//     async () => {
//       const granted =
//         await requestPermission();

//       if (!granted) {
//         return;
//       }

//       Geolocation.getCurrentPosition(
//         position => {
//           const latitude =
//             position.coords
//               .latitude;

//           const longitude =
//             position.coords
//               .longitude;

//           /* LIVE LOCATION */
//           setLiveLocation({
//             latitude,
//             longitude,
//           });

//           /* CENTER PIN */
//           setLocation({
//             latitude,
//             longitude,
//           });

//           /* LIVE ADDRESS */
//           getLiveAddress(
//             latitude,
//             longitude,
//           );

//           /* DELIVERY ADDRESS */
//           getAddress(
//             latitude,
//             longitude,
//           );

//           /* CAMERA */
//           cameraRef.current?.setCamera(
//             {
//               centerCoordinate:
//                 [
//                   longitude,
//                   latitude,
//                 ],
//               zoomLevel: 16,
//               animationDuration: 1200,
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

//   /* ---------------- LIVE LOCATION WATCH ---------------- */

//   useEffect(() => {
//     getCurrentLocation();

//     const watchId =
//       Geolocation.watchPosition(
//         position => {
//           const latitude =
//             position.coords
//               .latitude;

//           const longitude =
//             position.coords
//               .longitude;

//           /* UPDATE LIVE BLUE DOT */
//           setLiveLocation({
//             latitude,
//             longitude,
//           });

//           /* UPDATE LIVE ADDRESS */
//           getLiveAddress(
//             latitude,
//             longitude,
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
//       Geolocation.clearWatch(
//         watchId,
//       );
//     };
//   }, []);

//   /* ---------------- SEARCH PLACE ---------------- */

//   const searchPlace =
//     async (text: string) => {
//       setSearchText(text);

//       if (text.length < 2) {
//         setSearchResults([]);
//         return;
//       }

//       try {
//         const response =
//           await fetch(
//             `https://photon.komoot.io/api/?q=${text}&limit=8`,
//           );

//         const data: any =
//           await response.json();

//         setSearchResults(
//           data.features || [],
//         );
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* ---------------- SELECT SEARCH PLACE ---------------- */

//   const selectPlace = (
//     item: any,
//   ) => {
//     const latitude =
//       item.geometry
//         .coordinates[1];

//     const longitude =
//       item.geometry
//         .coordinates[0];

//     const placeName =
//       item.properties.name ||
//       '';

//     const city =
//       item.properties.city ||
//       '';

//     const state =
//       item.properties
//         .state || '';

//     const country =
//       item.properties
//         .country || '';

//     const fullAddress = `${placeName}, ${city}, ${state}, ${country}`;

//     setLocation({
//       latitude,
//       longitude,
//     });

//     setAddress(
//       fullAddress,
//     );

//     setSearchResults([]);

//     setSearchText('');

//     cameraRef.current?.setCamera(
//       {
//         centerCoordinate: [
//           longitude,
//           latitude,
//         ],
//         zoomLevel: 16,
//         animationDuration: 1200,
//       },
//     );
//   };

//   /* ---------------- GPS BUTTON ---------------- */

//   const moveToCurrentLocation =
//     () => {
//       cameraRef.current?.setCamera(
//         {
//           centerCoordinate:
//             [
//               liveLocation.longitude,
//               liveLocation.latitude,
//             ],
//           zoomLevel: 16,
//           animationDuration: 1200,
//         },
//       );

//       setLocation(
//         liveLocation,
//       );

//       getAddress(
//         liveLocation.latitude,
//         liveLocation.longitude,
//       );
//     };

//   /* ---------------- MAP DRAG ADDRESS UPDATE ---------------- */

//   const onMapIdle =
//     async () => {
//       try {
//         const center: number[] =
//           await mapRef.current?.getCenter();

//         if (!center) {
//           return;
//         }

//         const longitude =
//           center[0];

//         const latitude =
//           center[1];

//         /* UPDATE CENTER PIN */
//         setLocation({
//           latitude,
//           longitude,
//         });

//         /* UPDATE DELIVERY ADDRESS */
//         getAddress(
//           latitude,
//           longitude,
//         );
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* ---------------- LIVE LOCATION CIRCLE ---------------- */

//   const createCircle = (
//     center: number[],
//     radiusInKm: number,
//     points: number = 64,
//   ) => {
//     const coords:
//       number[][] = [];

//     for (
//       let i = 0;
//       i < points;
//       i++
//     ) {
//       const angle =
//         (i * 360) /
//         points;

//       const dx =
//         radiusInKm *
//         Math.cos(
//           (angle *
//             Math.PI) /
//             180,
//         );

//       const dy =
//         radiusInKm *
//         Math.sin(
//           (angle *
//             Math.PI) /
//             180,
//         );

//       coords.push([
//         center[0] +
//           dx / 111.32,
//         center[1] +
//           dy / 111.32,
//       ]);
//     }

//     coords.push(
//       coords[0],
//     );

//     return coords;
//   };

//   const circlePolygon =
//     useMemo(() => {
//       return {
//         type: 'Feature',
//         properties: {},
//         geometry: {
//           type: 'Polygon',
//           coordinates: [
//             createCircle(
//               [
//                 liveLocation.longitude,
//                 liveLocation.latitude,
//               ],
//               0.08,
//             ),
//           ],
//         },
//       };
//     }, [liveLocation]);

//   return (
//     <SafeAreaView
//       style={
//         styles.container
//       }>
//       <StatusBar
//         backgroundColor="#fff"
//         barStyle="dark-content"
//       />

//       {/* MAP */}
//       <MapLibreGL.MapView
//         ref={mapRef}
//         style={styles.map}
//         compassEnabled={
//           false
//         }
//         rotateEnabled={
//           false
//         }
//         logoEnabled={
//           false
//         }
//         attributionEnabled={
//           false
//         }
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         onRegionDidChange={
//           onMapIdle
//         }>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={16}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         {/* LIVE BLUE DOT */}
//         <MapLibreGL.MarkerView
//           id="liveLocation"
//           coordinate={[
//             liveLocation.longitude,
//             liveLocation.latitude,
//           ]}>
//           <View
//             style={
//               styles.liveMarkerOuter
//             }>
//             <View
//               style={
//                 styles.liveMarkerInner
//               }
//             />
//           </View>
//         </MapLibreGL.MarkerView>

//         {/* LIVE CIRCLE */}
//         <MapLibreGL.ShapeSource
//           id="circleSource"
//           shape={
//             circlePolygon as any
//           }>
//           <MapLibreGL.FillLayer
//             id="circleFill"
//             style={{
//               fillColor:
//                 'rgba(0,122,255,0.12)',
//             }}
//           />

//           <MapLibreGL.LineLayer
//             id="circleLine"
//             style={{
//               lineColor:
//                 '#007AFF',
//               lineWidth: 2,
//             }}
//           />
//         </MapLibreGL.ShapeSource>
//       </MapLibreGL.MapView>

//       {/* TOP SEARCH */}
//       <View
//         style={
//           styles.topContainer
//         }>
//         <TouchableOpacity
//           style={
//             styles.backButton
//           }
//           onPress={() =>
//             navigation.goBack()
//           }>
//           <Icon
//             name="arrow-back"
//             size={24}
//             color="#000"
//           />
//         </TouchableOpacity>

//         <View
//           style={
//             styles.searchBox
//           }>
//           <Icon
//             name="search"
//             size={22}
//             color="#777"
//           />

//           <TextInput
//             value={
//               searchText
//             }
//             onChangeText={
//               searchPlace
//             }
//             placeholder="Search area or address"
//             placeholderTextColor="#777"
//             style={
//               styles.input
//             }
//           />
//         </View>
//       </View>

//       {/* SEARCH RESULTS */}
//       {searchResults.length >
//         0 && (
//         <View
//           style={
//             styles.resultContainer
//           }>
//           <FlatList
//             data={
//               searchResults
//             }
//             keyboardShouldPersistTaps="handled"
//             keyExtractor={(
//               item,
//               index,
//             ) =>
//               index.toString()
//             }
//             renderItem={({
//               item,
//             }) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectPlace(
//                     item,
//                   )
//                 }>
//                 <Icon
//                   name="location"
//                   size={20}
//                   color="#ff6600"
//                 />

//                 <Text
//                   numberOfLines={
//                     2
//                   }
//                   style={
//                     styles.resultText
//                   }>
//                   {
//                     item
//                       .properties
//                       ?.name
//                   }
//                   ,
//                   {
//                     item
//                       .properties
//                       ?.city
//                   }
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         </View>
//       )}

//       {/* CENTER PIN */}
//       <View
//         pointerEvents="none"
//         style={
//           styles.centerPinContainer
//         }>
//         <View style={styles.pin}>
//           <View
//             style={
//               styles.pinInner
//             }
//           />
//         </View>
//       </View>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={
//           styles.gpsButton
//         }
//         onPress={
//           moveToCurrentLocation
//         }>
//         <Icon
//           name="locate"
//           size={24}
//           color="#ff6600"
//         />
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View
//         style={
//           styles.bottomCard
//         }>
//         <Text
//           style={
//             styles.title
//           }>
//           Place the pin at
//           exact delivery
//           location
//         </Text>

//         {/* LIVE CURRENT LOCATION */}
//         <View
//           style={[
//             styles.locationRow,
//             {
//               marginBottom: 20,
//             },
//           ]}>
//           <View
//             style={[
//               styles.iconBox,
//               {
//                 backgroundColor:
//                   '#007AFF',
//               },
//             ]}>
//             <Icon
//               name="locate"
//               size={18}
//               color="#fff"
//             />
//           </View>

//           <View style={{flex: 1}}>
//             <Text
//               style={
//                 styles.areaTitle
//               }>
//               Live Current
//               Location
//             </Text>

//             <Text
//               style={
//                 styles.address
//               }>
//               {liveAddress}
//             </Text>
//           </View>
//         </View>

//         {/* DELIVERY LOCATION */}
//         <View
//           style={
//             styles.locationRow
//           }>
//           <View
//             style={
//               styles.iconBox
//             }>
//             <Icon
//               name="location"
//               size={18}
//               color="#fff"
//             />
//           </View>

//           <View style={{flex: 1}}>
//             <Text
//               style={
//                 styles.areaTitle
//               }>
//               Delivery
//               Address
//             </Text>

//             <Text
//               style={
//                 styles.address
//               }>
//               {address}
//             </Text>
//           </View>
//         </View>

//         {/* CONFIRM BUTTON */}
//         <TouchableOpacity
//           style={
//             styles.confirmButton
//           }>
//           <Text
//             style={
//               styles.confirmText
//             }>
//             Confirm &
//             Proceed
//           </Text>
//         </TouchableOpacity>
//       </View>
//     </SafeAreaView>
//   );
// };

// export default
//   LocationPickerScreen;

// const styles =
//   StyleSheet.create({
//     container: {
//       flex: 1,
//     },

//     map: {
//       width,
//       height,
//     },

//     topContainer: {
//       position:
//         'absolute',
//       top: 15,
//       left: 15,
//       right: 15,
//       flexDirection:
//         'row',
//       alignItems:
//         'center',
//     },

//     backButton: {
//       width: 52,
//       height: 52,
//       borderRadius: 26,
//       backgroundColor:
//         '#fff',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//       marginRight: 12,
//       elevation: 5,
//     },

//     searchBox: {
//       flex: 1,
//       height: 56,
//       borderRadius: 18,
//       backgroundColor:
//         '#fff',
//       flexDirection:
//         'row',
//       alignItems:
//         'center',
//       paddingHorizontal: 15,
//       elevation: 5,
//     },

//     input: {
//       flex: 1,
//       marginLeft: 10,
//       color: '#000',
//       fontSize: 16,
//     },

//     resultContainer: {
//       position:
//         'absolute',
//       top: 85,
//       left: 15,
//       right: 15,
//       maxHeight: 300,
//       backgroundColor:
//         '#fff',
//       borderRadius: 18,
//       elevation: 10,
//     },

//     resultItem: {
//       flexDirection:
//         'row',
//       alignItems:
//         'center',
//       padding: 14,
//       borderBottomWidth:
//         0.5,
//       borderColor:
//         '#ddd',
//     },

//     resultText: {
//       flex: 1,
//       marginLeft: 12,
//       color: '#000',
//     },

//     centerPinContainer: {
//       position:
//         'absolute',
//       top: '38%',
//       alignSelf:
//         'center',
//     },

//     pin: {
//       width: 52,
//       height: 52,
//       borderRadius: 26,
//       backgroundColor:
//         '#ff5a00',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//       elevation: 10,
//     },

//     pinInner: {
//       width: 16,
//       height: 16,
//       borderRadius: 8,
//       backgroundColor:
//         '#fff',
//     },

//     gpsButton: {
//       position:
//         'absolute',
//       right: 18,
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
//       elevation: 10,
//     },

//     bottomCard: {
//       position:
//         'absolute',
//       bottom: 0,
//       left: 0,
//       right: 0,
//       backgroundColor:
//         '#fff',
//       borderTopLeftRadius: 30,
//       borderTopRightRadius: 30,
//       padding: 22,
//       maxHeight: 350,
//     },

//     title: {
//       fontSize: 16,
//       color: '#666',
//       marginBottom: 18,
//     },

//     locationRow: {
//       flexDirection:
//         'row',
//       alignItems:
//         'flex-start',
//     },

//     iconBox: {
//       width: 40,
//       height: 40,
//       borderRadius: 20,
//       backgroundColor:
//         '#ff6600',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//       marginRight: 14,
//     },

//     areaTitle: {
//       fontSize: 18,
//       fontWeight: '700',
//       color: '#000',
//       marginBottom: 8,
//     },

//     address: {
//       fontSize: 14,
//       color: '#666',
//       lineHeight: 22,
//       flexWrap: 'wrap',
//     },

//     confirmButton: {
//       marginTop: 25,
//       height: 58,
//       borderRadius: 16,
//       backgroundColor:
//         '#ff6600',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//     },

//     confirmText: {
//       color: '#fff',
//       fontSize: 20,
//       fontWeight: '700',
//     },

//     liveMarkerOuter: {
//       width: 40,
//       height: 40,
//       borderRadius: 20,
//       backgroundColor:
//         'rgba(0,122,255,0.20)',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//     },

//     liveMarkerInner: {
//       width: 16,
//       height: 16,
//       borderRadius: 8,
//       backgroundColor:
//         '#007AFF',
//     },
//   });





















// // LocationPickerScreen.tsx

// import React, {
//   useEffect,
//   useMemo,
//   useRef,
//   useState,
// } from 'react';

// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   SafeAreaView,
//   TextInput,
//   FlatList,
//   PermissionsAndroid,
//   Platform,
//   Dimensions,
//   StatusBar,
//   Image,
// } from 'react-native';

// import {
//   useNavigation,
// } from '@react-navigation/native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import Icon from 'react-native-vector-icons/Ionicons';

// const {width, height} =
//   Dimensions.get('window');

// const LocationPickerScreen = () => {
//   const navigation =
//     useNavigation<any>();

//   const cameraRef =
//     useRef<any>(null);

//   const mapRef =
//     useRef<any>(null);

//   /* ---------------- CENTER PIN LOCATION ---------------- */

//   const [location, setLocation] =
//     useState({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   /* ---------------- LIVE GPS LOCATION ---------------- */

//   const [
//     liveLocation,
//     setLiveLocation,
//   ] = useState({
//     latitude: 22.5726,
//     longitude: 88.3639,
//   });

//   /* ---------------- PIN ADDRESS ---------------- */

//   const [address, setAddress] =
//     useState(
//       'Loading address...',
//     );

//   /* ---------------- LIVE ADDRESS ---------------- */

//   const [
//     liveAddress,
//     setLiveAddress,
//   ] = useState(
//     'Loading live location...',
//   );

//   /* ---------------- SEARCH ---------------- */

//   const [
//     searchText,
//     setSearchText,
//   ] = useState('');

//   const [
//     searchResults,
//     setSearchResults,
//   ] = useState<any[]>([]);

//   /* ---------------- LOCATION PERMISSION ---------------- */

//   const requestPermission =
//     async () => {
//       if (
//         Platform.OS ===
//         'android'
//       ) {
//         const granted =
//           await PermissionsAndroid.request(
//             PermissionsAndroid
//               .PERMISSIONS
//               .ACCESS_FINE_LOCATION,
//           );

//         return (
//           granted ===
//           PermissionsAndroid
//             .RESULTS.GRANTED
//         );
//       }

//       return true;
//     };

//   /* ---------------- GET PIN ADDRESS ---------------- */

//   const getAddress =
//     async (
//       latitude: number,
//       longitude: number,
//     ) => {
//       try {
//         const response =
//           await fetch(
//             `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
//           );

//         const data: any =
//           await response.json();

//         if (
//           data?.display_name
//         ) {
//           setAddress(
//             data.display_name,
//           );
//         }
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* ---------------- GET LIVE ADDRESS ---------------- */

//   const getLiveAddress =
//     async (
//       latitude: number,
//       longitude: number,
//     ) => {
//       try {
//         const response =
//           await fetch(
//             `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
//           );

//         const data: any =
//           await response.json();

//         if (
//           data?.display_name
//         ) {
//           setLiveAddress(
//             data.display_name,
//           );
//         }
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* ---------------- CURRENT LOCATION ---------------- */

//   const getCurrentLocation =
//     async () => {
//       const granted =
//         await requestPermission();

//       if (!granted) {
//         return;
//       }

//       Geolocation.getCurrentPosition(
//         position => {
//           const latitude =
//             position.coords
//               .latitude;

//           const longitude =
//             position.coords
//               .longitude;

//           /* LIVE DOT */
//           setLiveLocation({
//             latitude,
//             longitude,
//           });

//           /* CENTER PIN */
//           setLocation({
//             latitude,
//             longitude,
//           });

//           /* LIVE ADDRESS */
//           getLiveAddress(
//             latitude,
//             longitude,
//           );

//           /* PIN ADDRESS */
//           getAddress(
//             latitude,
//             longitude,
//           );

//           /* CAMERA */
//           cameraRef.current?.setCamera(
//             {
//               centerCoordinate:
//                 [
//                   longitude,
//                   latitude,
//                 ],
//               zoomLevel: 16,
//               animationDuration: 1200,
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

//   /* ---------------- LIVE LOCATION WATCH ---------------- */

//   useEffect(() => {
//     getCurrentLocation();

//     const watchId =
//       Geolocation.watchPosition(
//         position => {
//           const latitude =
//             position.coords
//               .latitude;

//           const longitude =
//             position.coords
//               .longitude;

//           /* LIVE DOT */
//           setLiveLocation({
//             latitude,
//             longitude,
//           });

//           /* LIVE ADDRESS */
//           getLiveAddress(
//             latitude,
//             longitude,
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
//       Geolocation.clearWatch(
//         watchId,
//       );
//     };
//   }, []);

//   /* ---------------- SEARCH PLACE ---------------- */

//   const searchPlace =
//     async (text: string) => {
//       setSearchText(text);

//       if (text.length < 2) {
//         setSearchResults([]);
//         return;
//       }

//       try {
//         const response =
//           await fetch(
//             `https://photon.komoot.io/api/?q=${text}&limit=8`,
//           );

//         const data: any =
//           await response.json();

//         setSearchResults(
//           data.features || [],
//         );
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* ---------------- SELECT PLACE ---------------- */

//   const selectPlace = (
//     item: any,
//   ) => {
//     const latitude =
//       item.geometry
//         .coordinates[1];

//     const longitude =
//       item.geometry
//         .coordinates[0];

//     const placeName =
//       item.properties.name ||
//       '';

//     const city =
//       item.properties.city ||
//       '';

//     const state =
//       item.properties
//         .state || '';

//     const country =
//       item.properties
//         .country || '';

//     const fullAddress = `${placeName}, ${city}, ${state}, ${country}`;

//     setLocation({
//       latitude,
//       longitude,
//     });

//     setAddress(
//       fullAddress,
//     );

//     setSearchResults([]);

//     setSearchText('');

//     cameraRef.current?.setCamera(
//       {
//         centerCoordinate: [
//           longitude,
//           latitude,
//         ],
//         zoomLevel: 16,
//         animationDuration: 1200,
//       },
//     );
//   };

//   /* ---------------- GPS BUTTON ---------------- */

//   const moveToCurrentLocation =
//     () => {
//       cameraRef.current?.setCamera(
//         {
//           centerCoordinate:
//             [
//               liveLocation.longitude,
//               liveLocation.latitude,
//             ],
//           zoomLevel: 16,
//           animationDuration: 1200,
//         },
//       );

//       setLocation(
//         liveLocation,
//       );

//       getAddress(
//         liveLocation.latitude,
//         liveLocation.longitude,
//       );
//     };

//   /* ---------------- MAP MOVE ---------------- */

//   const onMapIdle =
//     async () => {
//       try {
//         const center: number[] =
//           await mapRef.current?.getCenter();

//         if (!center) {
//           return;
//         }

//         const longitude =
//           center[0];

//         const latitude =
//           center[1];

//         setLocation({
//           latitude,
//           longitude,
//         });

//         getAddress(
//           latitude,
//           longitude,
//         );
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* ---------------- CREATE CIRCLE ---------------- */

//   const createCircle = (
//     center: number[],
//     radiusInKm: number,
//     points: number = 64,
//   ) => {
//     const coords:
//       number[][] = [];

//     for (
//       let i = 0;
//       i < points;
//       i++
//     ) {
//       const angle =
//         (i * 360) /
//         points;

//       const dx =
//         radiusInKm *
//         Math.cos(
//           (angle *
//             Math.PI) /
//             180,
//         );

//       const dy =
//         radiusInKm *
//         Math.sin(
//           (angle *
//             Math.PI) /
//             180,
//         );

//       coords.push([
//         center[0] +
//           dx / 111.32,
//         center[1] +
//           dy / 111.32,
//       ]);
//     }

//     coords.push(
//       coords[0],
//     );

//     return coords;
//   };

//   /* ---------------- LIVE CIRCLE ---------------- */

//   const circlePolygon =
//     useMemo(() => {
//       return {
//         type: 'Feature',
//         properties: {},
//         geometry: {
//           type: 'Polygon',
//           coordinates: [
//             createCircle(
//               [
//                 liveLocation.longitude,
//                 liveLocation.latitude,
//               ],
//               0.08,
//             ),
//           ],
//         },
//       };
//     }, [liveLocation]);

//   return (
//     <SafeAreaView
//       style={
//         styles.container
//       }>
//       <StatusBar
//         backgroundColor="#fff"
//         barStyle="dark-content"
//       />

//       {/* MAP */}
//       <MapLibreGL.MapView
//         ref={mapRef}
//         style={styles.map}
//         compassEnabled={
//           false
//         }
//         rotateEnabled={
//           false
//         }
//         logoEnabled={
//           false
//         }
//         attributionEnabled={
//           false
//         }
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         onRegionDidChange={
//           onMapIdle
//         }>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={14}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         {/* LIVE BLUE DOT */}
//         <MapLibreGL.MarkerView
//           id="liveLocation"
//           coordinate={[
//             liveLocation.longitude,
//             liveLocation.latitude,
//           ]}>
//           <View
//             style={
//               styles.liveMarkerOuter
//             }>
//             <View
//               style={
//                 styles.liveMarkerInner
//               }
//             />
//           </View>
//         </MapLibreGL.MarkerView>

//         {/* LIVE CIRCLE */}
//         <MapLibreGL.ShapeSource
//           id="circleSource"
//           shape={
//             circlePolygon as any
//           }>
//           <MapLibreGL.FillLayer
//             id="circleFill"
//             style={{
//               fillColor:
//                 'rgba(0,122,255,0.12)',
//             }}
//           />

//           <MapLibreGL.LineLayer
//             id="circleLine"
//             style={{
//               lineColor:
//                 '#007AFF',
//               lineWidth: 2,
//             }}
//           />
//         </MapLibreGL.ShapeSource>
//       </MapLibreGL.MapView>

//       {/* TOP SEARCH */}
//       <View
//         style={
//           styles.topContainer
//         }>
//         <TouchableOpacity
//           style={
//             styles.backButton
//           }
//           onPress={() =>
//             navigation.goBack()
//           }>
//           <Icon
//             name="arrow-back"
//             size={24}
//             color="#000"
//           />
//         </TouchableOpacity>

//         <View
//           style={
//             styles.searchBox
//           }>
//           <Icon
//             name="search"
//             size={22}
//             color="#777"
//           />

//           <TextInput
//             value={
//               searchText
//             }
//             onChangeText={
//               searchPlace
//             }
//             placeholder="Search area or address"
//             placeholderTextColor="#777"
//             style={
//               styles.input
//             }
//           />
//         </View>
//       </View>

//       {/* SEARCH RESULTS */}
//       {searchResults.length >
//         0 && (
//         <View
//           style={
//             styles.resultContainer
//           }>
//           <FlatList
//             data={
//               searchResults
//             }
//             keyboardShouldPersistTaps="handled"
//             keyExtractor={(
//               item,
//               index,
//             ) =>
//               index.toString()
//             }
//             renderItem={({
//               item,
//             }) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectPlace(
//                     item,
//                   )
//                 }>
//                 <Icon
//                   name="location"
//                   size={20}
//                   color="#ff6600"
//                 />

//                 <Text
//                   numberOfLines={
//                     2
//                   }
//                   style={
//                     styles.resultText
//                   }>
//                   {
//                     item
//                       .properties
//                       ?.name
//                   }
//                   ,
//                   {
//                     item
//                       .properties
//                       ?.city
//                   }
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         </View>
//       )}

//       {/* CENTER PIN */}
//       <View
//         pointerEvents="none"
//         style={
//           styles.centerPinContainer
//         }>
//         {/* <View
//           style={styles.pin}>
//           <View
//             style={
//               styles.pinInner
//             }
//           />
//         </View> */}

//          <Image
//     source={require('../assets/images/gps.png')}
//     style={styles.centerPinImage}
//     resizeMode="contain"
//   />
//       </View>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={
//           styles.gpsButton
//         }
//         onPress={
//           moveToCurrentLocation
//         }>
//         <Icon
//           name="locate"
//           size={24}
//           color="#ff6600"
//         />
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View
//         style={
//           styles.bottomCard
//         }>
//         <Text
//           style={
//             styles.title
//           }>
//           Location
//         </Text>

//         <View
//           style={
//             styles.locationRow
//           }>
//           <View
//             style={
//               styles.iconBox
//             }>
//             <Icon
//               name="location"
//               size={18}
//               color="#fff"
//             />
//           </View>

//           <View
//             style={{
//               flex: 1,
//             }}>
//             <Text
//               style={
//                 styles.areaTitle
//               }>
//               Delivery Location
//             </Text>

//             <Text
//               numberOfLines={3}
//               style={
//                 styles.address
//               }>
//               {liveAddress}
//             </Text>
//           </View>
//         </View>

//         <TouchableOpacity
//           style={
//             styles.confirmButton
//           }>
//           <Text
//             style={
//               styles.confirmText
//             }>
//             Confirm &
//             Proceed
//           </Text>
//         </TouchableOpacity>
//       </View>
//     </SafeAreaView>
//   );
// };

// export default
//   LocationPickerScreen;

// const styles =
//   StyleSheet.create({
//     container: {
//       flex: 1,
//     },

//     map: {
//       width,
//       height,
//     },

//     topContainer: {
//       position:
//         'absolute',
//       top: 15,
//       left: 15,
//       right: 15,
//       flexDirection:
//         'row',
//       alignItems:
//         'center',
//     },

//     backButton: {
//       width: 52,
//       height: 52,
//       borderRadius: 26,
//       backgroundColor:
//         '#fff',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//       marginRight: 12,
//       elevation: 5,
//     },

//     searchBox: {
//       flex: 1,
//       height: 56,
//       borderRadius: 18,
//       backgroundColor:
//         '#fff',
//       flexDirection:
//         'row',
//       alignItems:
//         'center',
//       paddingHorizontal: 15,
//       elevation: 5,
//     },

//     input: {
//       flex: 1,
//       marginLeft: 10,
//       color: '#000',
//       fontSize: 16,
//     },

//     resultContainer: {
//       position:
//         'absolute',
//       top: 85,
//       left: 15,
//       right: 15,
//       maxHeight: 300,
//       backgroundColor:
//         '#fff',
//       borderRadius: 18,
//       elevation: 10,
//     },

//     resultItem: {
//       flexDirection:
//         'row',
//       alignItems:
//         'center',
//       padding: 14,
//       borderBottomWidth:
//         0.5,
//       borderColor:
//         '#ddd',
//     },

//     resultText: {
//       flex: 1,
//       marginLeft: 12,
//       color: '#000',
//     },

//     centerPinContainer: {
//       position:
//         'absolute',
//       top: '38%',
//       alignSelf:
//         'center',
//     },
//     centerPinImage: {
//   width: 60,
//   height: 60,
// },

//     pin: {
//       width: 52,
//       height: 52,
//       borderRadius: 26,
//       backgroundColor:
//         '#ff5a00',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//       elevation: 10,
//     },

//     pinInner: {
//       width: 16,
//       height: 16,
//       borderRadius: 8,
//       backgroundColor:
//         '#fff',
//     },

//     gpsButton: {
//       position:
//         'absolute',
//       right: 18,
//       bottom: 260,
//       width: 58,
//       height: 58,
//       borderRadius: 29,
//       backgroundColor:
//         '#fff',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//       elevation: 10,
//     },

//     bottomCard: {
//       position:
//         'absolute',
//       bottom: 0,
//       left: 0,
//       right: 0,
//       backgroundColor:
//         '#fff',
//       borderTopLeftRadius: 30,
//       borderTopRightRadius: 30,
//       padding: 22,
//     },

//     title: {
//       fontSize: 16,
//       color: '#666',
//       marginBottom: 18,
//     },

//     locationRow: {
//       flexDirection:
//         'row',
//       alignItems:
//         'flex-start',
//     },

//     iconBox: {
//       width: 40,
//       height: 40,
//       borderRadius: 20,
//       backgroundColor:
//         '#ff6600',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//       marginRight: 14,
//     },

//     areaTitle: {
//       fontSize: 22,
//       fontWeight: '700',
//       color: '#000',
//       marginBottom: 8,
//     },

//     address: {
//       fontSize: 15,
//       color: '#666',
//       lineHeight: 22,
//     },

//     confirmButton: {
//       marginTop: 25,
//       height: 58,
//       borderRadius: 16,
//       backgroundColor:
//         '#ff6600',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//     },

//     confirmText: {
//       color: '#fff',
//       fontSize: 20,
//       fontWeight: '700',
//     },

//     liveMarkerOuter: {
//       width: 40,
//       height: 40,
//       borderRadius: 20,
//       backgroundColor:
//         'rgba(0,122,255,0.20)',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//     },

//     liveMarkerInner: {
//       width: 16,
//       height: 16,
//       borderRadius: 8,
//       backgroundColor:
//         '#007AFF',
//     },
//   });































// // LocationPickerScreen.tsx

// import React, {
//   useEffect,
//   useMemo,
//   useRef,
//   useState,
// } from 'react';

// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   SafeAreaView,
//   TextInput,
//   FlatList,
//   PermissionsAndroid,
//   Platform,
//   Dimensions,
//   StatusBar,
// } from 'react-native';

// import {
//   useNavigation,
// } from '@react-navigation/native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import Icon from 'react-native-vector-icons/Ionicons';

// const {width, height} =
//   Dimensions.get('window');

// const LocationPickerScreen = () => {
//   const navigation =
//     useNavigation<any>();

//   const cameraRef =
//     useRef<any>(null);

//   const mapRef =
//     useRef<any>(null);

//   /* ---------------- CENTER LOCATION ---------------- */

//   const [location, setLocation] =
//     useState({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   /* ---------------- LIVE LOCATION ---------------- */

//   const [
//     liveLocation,
//     setLiveLocation,
//   ] = useState({
//     latitude: 22.5726,
//     longitude: 88.3639,
//   });

//   /* ---------------- ADDRESS ---------------- */

//   const [address, setAddress] =
//     useState(
//       'Loading address...',
//     );

//   /* ---------------- SEARCH ---------------- */

//   const [
//     searchText,
//     setSearchText,
//   ] = useState('');

//   const [
//     searchResults,
//     setSearchResults,
//   ] = useState<any[]>([]);

//   /* ---------------- LOCATION PERMISSION ---------------- */

//   const requestPermission =
//     async () => {
//       if (
//         Platform.OS ===
//         'android'
//       ) {
//         const granted =
//           await PermissionsAndroid.request(
//             PermissionsAndroid
//               .PERMISSIONS
//               .ACCESS_FINE_LOCATION,
//           );

//         return (
//           granted ===
//           PermissionsAndroid
//             .RESULTS.GRANTED
//         );
//       }

//       return true;
//     };

//   /* ---------------- GET ADDRESS ---------------- */

//   const getAddress =
//     async (
//       latitude: number,
//       longitude: number,
//     ) => {
//       try {
//         const response =
//           await fetch(
//             `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
//           );

//         const data: any =
//           await response.json();

//         if (
//           data?.display_name
//         ) {
//           setAddress(
//             data.display_name,
//           );
//         }
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* ---------------- CURRENT LOCATION ---------------- */

//   const getCurrentLocation =
//     async () => {
//       const granted =
//         await requestPermission();

//       if (!granted) {
//         return;
//       }

//       Geolocation.getCurrentPosition(
//         position => {
//           const latitude =
//             position.coords
//               .latitude;

//           const longitude =
//             position.coords
//               .longitude;

//           /* LIVE DOT */
//           setLiveLocation({
//             latitude,
//             longitude,
//           });

//           /* CENTER PIN */
//           setLocation({
//             latitude,
//             longitude,
//           });

//           /* ADDRESS */
//           getAddress(
//             latitude,
//             longitude,
//           );

//           /* CAMERA */
//           cameraRef.current?.setCamera(
//             {
//               centerCoordinate:
//                 [
//                   longitude,
//                   latitude,
//                 ],
//               zoomLevel: 16,
//               animationDuration: 1200,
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

//   /* ---------------- LIVE LOCATION WATCH ---------------- */

//   useEffect(() => {
//     getCurrentLocation();

//     const watchId =
//       Geolocation.watchPosition(
//         position => {
//           const latitude =
//             position.coords
//               .latitude;

//           const longitude =
//             position.coords
//               .longitude;

//           /* LIVE BLUE DOT */
//           setLiveLocation({
//             latitude,
//             longitude,
//           });

//           /* UPDATE CARD LOCATION */
//           setLocation({
//             latitude,
//             longitude,
//           });

//           /* UPDATE ADDRESS */
//           getAddress(
//             latitude,
//             longitude,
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
//       Geolocation.clearWatch(
//         watchId,
//       );
//     };
//   }, []);

//   /* ---------------- SEARCH PLACE ---------------- */

//   const searchPlace =
//     async (text: string) => {
//       setSearchText(text);

//       if (text.length < 2) {
//         setSearchResults([]);
//         return;
//       }

//       try {
//         const response =
//           await fetch(
//             `https://photon.komoot.io/api/?q=${text}&limit=8`,
//           );

//         const data: any =
//           await response.json();

//         setSearchResults(
//           data.features || [],
//         );
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* ---------------- SELECT PLACE ---------------- */

//   const selectPlace = (
//     item: any,
//   ) => {
//     const latitude =
//       item.geometry
//         .coordinates[1];

//     const longitude =
//       item.geometry
//         .coordinates[0];

//     const placeName =
//       item.properties.name ||
//       '';

//     const city =
//       item.properties.city ||
//       '';

//     const state =
//       item.properties
//         .state || '';

//     const country =
//       item.properties
//         .country || '';

//     const fullAddress = `${placeName}, ${city}, ${state}, ${country}`;

//     setLocation({
//       latitude,
//       longitude,
//     });

//     setAddress(
//       fullAddress,
//     );

//     setSearchResults([]);

//     setSearchText('');

//     cameraRef.current?.setCamera(
//       {
//         centerCoordinate: [
//           longitude,
//           latitude,
//         ],
//         zoomLevel: 16,
//         animationDuration: 1200,
//       },
//     );
//   };

//   /* ---------------- GPS BUTTON ---------------- */

//   const moveToCurrentLocation =
//     () => {
//       cameraRef.current?.setCamera(
//         {
//           centerCoordinate:
//             [
//               liveLocation.longitude,
//               liveLocation.latitude,
//             ],
//           zoomLevel: 16,
//           animationDuration: 1200,
//         },
//       );

//       setLocation(
//         liveLocation,
//       );

//       getAddress(
//         liveLocation.latitude,
//         liveLocation.longitude,
//       );
//     };

//   /* ---------------- MAP MOVE ---------------- */

//   const onMapIdle =
//     async () => {
//       try {
//         const center: number[] =
//           await mapRef.current?.getCenter();

//         if (!center) {
//           return;
//         }

//         const longitude =
//           center[0];

//         const latitude =
//           center[1];

//         setLocation({
//           latitude,
//           longitude,
//         });

//         getAddress(
//           latitude,
//           longitude,
//         );
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* ---------------- CREATE CIRCLE ---------------- */

//   const createCircle = (
//     center: number[],
//     radiusInKm: number,
//     points: number = 64,
//   ) => {
//     const coords:
//       number[][] = [];

//     for (
//       let i = 0;
//       i < points;
//       i++
//     ) {
//       const angle =
//         (i * 360) /
//         points;

//       const dx =
//         radiusInKm *
//         Math.cos(
//           (angle *
//             Math.PI) /
//             180,
//         );

//       const dy =
//         radiusInKm *
//         Math.sin(
//           (angle *
//             Math.PI) /
//             180,
//         );

//       coords.push([
//         center[0] +
//           dx / 111.32,
//         center[1] +
//           dy / 111.32,
//       ]);
//     }

//     coords.push(
//       coords[0],
//     );

//     return coords;
//   };

//   /* ---------------- LIVE CIRCLE ---------------- */

//   const circlePolygon =
//     useMemo(() => {
//       return {
//         type: 'Feature',
//         properties: {},
//         geometry: {
//           type: 'Polygon',
//           coordinates: [
//             createCircle(
//               [
//                 liveLocation.longitude,
//                 liveLocation.latitude,
//               ],
//               0.08,
//             ),
//           ],
//         },
//       };
//     }, [liveLocation]);

//   return (
//     <SafeAreaView
//       style={
//         styles.container
//       }>
//       <StatusBar
//         backgroundColor="#fff"
//         barStyle="dark-content"
//       />

//       {/* MAP */}
//       <MapLibreGL.MapView
//         ref={mapRef}
//         style={styles.map}
//         compassEnabled={
//           false
//         }
//         rotateEnabled={
//           false
//         }
//         logoEnabled={
//           false
//         }
//         attributionEnabled={
//           false
//         }
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         onRegionDidChange={
//           onMapIdle
//         }>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={16}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         {/* LIVE BLUE DOT */}
//         <MapLibreGL.MarkerView
//           id="liveLocation"
//           coordinate={[
//             liveLocation.longitude,
//             liveLocation.latitude,
//           ]}>
//           <View
//             style={
//               styles.liveMarkerOuter
//             }>
//             <View
//               style={
//                 styles.liveMarkerInner
//               }
//             />
//           </View>
//         </MapLibreGL.MarkerView>

//         {/* LIVE CIRCLE */}
//         <MapLibreGL.ShapeSource
//           id="circleSource"
//           shape={
//             circlePolygon as any
//           }>
//           <MapLibreGL.FillLayer
//             id="circleFill"
//             style={{
//               fillColor:
//                 'rgba(0,122,255,0.12)',
//             }}
//           />

//           <MapLibreGL.LineLayer
//             id="circleLine"
//             style={{
//               lineColor:
//                 '#007AFF',
//               lineWidth: 2,
//             }}
//           />
//         </MapLibreGL.ShapeSource>
//       </MapLibreGL.MapView>

//       {/* TOP SEARCH */}
//       <View
//         style={
//           styles.topContainer
//         }>
//         {/* BACK */}
//         <TouchableOpacity
//           style={
//             styles.backButton
//           }
//           onPress={() =>
//             navigation.goBack()
//           }>
//           <Icon
//             name="arrow-back"
//             size={24}
//             color="#000"
//           />
//         </TouchableOpacity>

//         {/* SEARCH */}
//         <View
//           style={
//             styles.searchBox
//           }>
//           <Icon
//             name="search"
//             size={22}
//             color="#777"
//           />

//           <TextInput
//             value={
//               searchText
//             }
//             onChangeText={
//               searchPlace
//             }
//             placeholder="Search area or address"
//             placeholderTextColor="#777"
//             style={
//               styles.input
//             }
//           />
//         </View>
//       </View>

//       {/* SEARCH RESULTS */}
//       {searchResults.length >
//         0 && (
//         <View
//           style={
//             styles.resultContainer
//           }>
//           <FlatList
//             data={
//               searchResults
//             }
//             keyboardShouldPersistTaps="handled"
//             keyExtractor={(
//               item,
//               index,
//             ) =>
//               index.toString()
//             }
//             renderItem={({
//               item,
//             }) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectPlace(
//                     item,
//                   )
//                 }>
//                 <Icon
//                   name="location"
//                   size={20}
//                   color="#ff6600"
//                 />

//                 <Text
//                   numberOfLines={
//                     2
//                   }
//                   style={
//                     styles.resultText
//                   }>
//                   {
//                     item
//                       .properties
//                       ?.name
//                   }
//                   ,
//                   {
//                     item
//                       .properties
//                       ?.city
//                   }
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         </View>
//       )}

//       {/* CENTER PIN */}
//       <View
//         pointerEvents="none"
//         style={
//           styles.centerPinContainer
//         }>
//         <View
//           style={styles.pin}>
//           <View
//             style={
//               styles.pinInner
//             }
//           />
//         </View>
//       </View>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={
//           styles.gpsButton
//         }
//         onPress={
//           moveToCurrentLocation
//         }>
//         <Icon
//           name="locate"
//           size={24}
//           color="#ff6600"
//         />
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View
//         style={
//           styles.bottomCard
//         }>
//         <Text
//           style={
//             styles.title
//           }>
//           Place the pin at
//           exact delivery
//           location
//         </Text>

//         <View
//           style={
//             styles.locationRow
//           }>
//           <View
//             style={
//               styles.iconBox
//             }>
//             <Icon
//               name="location"
//               size={18}
//               color="#fff"
//             />
//           </View>

//           <View
//             style={{
//               flex: 1,
//             }}>
//             <Text
//               style={
//                 styles.areaTitle
//               }>
//               Delivery
//               Location
//             </Text>

//             <Text
//               numberOfLines={
//                 3
//               }
//               style={
//                 styles.address
//               }>
//               {address}
//             </Text>
//           </View>
//         </View>

//         {/* CONFIRM BUTTON */}
//         <TouchableOpacity
//           style={
//             styles.confirmButton
//           }>
//           <Text
//             style={
//               styles.confirmText
//             }>
//             Confirm &
//             Proceed
//           </Text>
//         </TouchableOpacity>
//       </View>
//     </SafeAreaView>
//   );
// };

// export default
//   LocationPickerScreen;

// /* ---------------- STYLES ---------------- */

// const styles =
//   StyleSheet.create({
//     container: {
//       flex: 1,
//     },

//     map: {
//       width,
//       height,
//     },

//     topContainer: {
//       position:
//         'absolute',
//       top: 15,
//       left: 15,
//       right: 15,
//       flexDirection:
//         'row',
//       alignItems:
//         'center',
//     },

//     backButton: {
//       width: 52,
//       height: 52,
//       borderRadius: 26,
//       backgroundColor:
//         '#fff',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//       marginRight: 12,
//       elevation: 5,
//     },

//     searchBox: {
//       flex: 1,
//       height: 56,
//       borderRadius: 18,
//       backgroundColor:
//         '#fff',
//       flexDirection:
//         'row',
//       alignItems:
//         'center',
//       paddingHorizontal: 15,
//       elevation: 5,
//     },

//     input: {
//       flex: 1,
//       marginLeft: 10,
//       color: '#000',
//       fontSize: 16,
//     },

//     resultContainer: {
//       position:
//         'absolute',
//       top: 85,
//       left: 15,
//       right: 15,
//       maxHeight: 300,
//       backgroundColor:
//         '#fff',
//       borderRadius: 18,
//       elevation: 10,
//     },

//     resultItem: {
//       flexDirection:
//         'row',
//       alignItems:
//         'center',
//       padding: 14,
//       borderBottomWidth:
//         0.5,
//       borderColor:
//         '#ddd',
//     },

//     resultText: {
//       flex: 1,
//       marginLeft: 12,
//       color: '#000',
//     },

//     centerPinContainer: {
//       position:
//         'absolute',
//       top: '38%',
//       alignSelf:
//         'center',
//     },

//     pin: {
//       width: 52,
//       height: 52,
//       borderRadius: 26,
//       backgroundColor:
//         '#ff5a00',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//       elevation: 10,
//     },

//     pinInner: {
//       width: 16,
//       height: 16,
//       borderRadius: 8,
//       backgroundColor:
//         '#fff',
//     },

//     gpsButton: {
//       position:
//         'absolute',
//       right: 18,
//       bottom: 260,
//       width: 58,
//       height: 58,
//       borderRadius: 29,
//       backgroundColor:
//         '#fff',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//       elevation: 10,
//     },

//     bottomCard: {
//       position:
//         'absolute',
//       bottom: 0,
//       left: 0,
//       right: 0,
//       backgroundColor:
//         '#fff',
//       borderTopLeftRadius: 30,
//       borderTopRightRadius: 30,
//       padding: 22,
//     },

//     title: {
//       fontSize: 16,
//       color: '#666',
//       marginBottom: 18,
//     },

//     locationRow: {
//       flexDirection:
//         'row',
//       alignItems:
//         'flex-start',
//     },

//     iconBox: {
//       width: 40,
//       height: 40,
//       borderRadius: 20,
//       backgroundColor:
//         '#ff6600',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//       marginRight: 14,
//     },

//     areaTitle: {
//       fontSize: 22,
//       fontWeight: '700',
//       color: '#000',
//       marginBottom: 8,
//     },

//     address: {
//       fontSize: 15,
//       color: '#666',
//       lineHeight: 22,
//     },

//     confirmButton: {
//       marginTop: 25,
//       height: 58,
//       borderRadius: 16,
//       backgroundColor:
//         '#ff6600',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//     },

//     confirmText: {
//       color: '#fff',
//       fontSize: 20,
//       fontWeight: '700',
//     },

//     liveMarkerOuter: {
//       width: 40,
//       height: 40,
//       borderRadius: 20,
//       backgroundColor:
//         'rgba(0,122,255,0.20)',
//       justifyContent:
//         'center',
//       alignItems:
//         'center',
//     },

//     liveMarkerInner: {
//       width: 16,
//       height: 16,
//       borderRadius: 8,
//       backgroundColor:
//         '#007AFF',
//     },
//   });

























// // LocationPickerScreen.tsx

// import React, {
//   useEffect,
//   useMemo,
//   useRef,
//   useState,
// } from 'react';
// import {
//   useNavigation,
// } from '@react-navigation/native';
// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   SafeAreaView,
//   TextInput,
//   FlatList,
//   PermissionsAndroid,
//   Platform,
//   Dimensions,
//   StatusBar,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import Icon from 'react-native-vector-icons/Ionicons';

// const {width, height} = Dimensions.get('window');

// const LocationPickerScreen = () => {
//   const navigation = useNavigation<any>();
//   const cameraRef = useRef<any>(null);

//   const mapRef = useRef<any>(null);

//   /* ---------------- CENTER PIN LOCATION ---------------- */

//   const [location, setLocation] =
//     useState({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   /* ---------------- LIVE GPS LOCATION ---------------- */

//   const [liveLocation, setLiveLocation] =
//     useState({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   /* ---------------- ADDRESS ---------------- */

//   const [address, setAddress] =
//     useState('Loading address...');

//   /* ---------------- SEARCH ---------------- */

//   const [searchText, setSearchText] =
//     useState('');

//   const [searchResults, setSearchResults] =
//     useState<any[]>([]);

//   /* ---------------- LOCATION PERMISSION ---------------- */

//   const requestPermission =
//     async () => {
//       if (Platform.OS === 'android') {
//         const granted =
//           await PermissionsAndroid.request(
//             PermissionsAndroid.PERMISSIONS
//               .ACCESS_FINE_LOCATION,
//           );

//         return (
//           granted ===
//           PermissionsAndroid.RESULTS.GRANTED
//         );
//       }

//       return true;
//     };

//   /* ---------------- GET ADDRESS ---------------- */

//   const getAddress = async (
//     latitude: number,
//     longitude: number,
//   ) => {
//     try {
//       const response = await fetch(
//         `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
//       );

//       const data: any =
//         await response.json();

//       if (data?.display_name) {
//         setAddress(
//           data.display_name,
//         );
//       }
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   /* ---------------- GET CURRENT LOCATION ---------------- */

//   const getCurrentLocation =
//     async () => {
//       const granted =
//         await requestPermission();

//       if (!granted) {
//         return;
//       }

//       Geolocation.getCurrentPosition(
//         position => {
//           const latitude =
//             position.coords.latitude;

//           const longitude =
//             position.coords.longitude;

//           /* LIVE DOT */
//           setLiveLocation({
//             latitude,
//             longitude,
//           });

//           /* CENTER PIN */
//           setLocation({
//             latitude,
//             longitude,
//           });

//           /* ADDRESS */
//           getAddress(
//             latitude,
//             longitude,
//           );

//           /* CAMERA */
//           cameraRef.current?.setCamera({
//             centerCoordinate: [
//               longitude,
//               latitude,
//             ],
//             zoomLevel: 16,
//             animationDuration: 1200,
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

//   /* ---------------- LIVE LOCATION WATCH ---------------- */

//   useEffect(() => {
//     getCurrentLocation();

//     const watchId =
//       Geolocation.watchPosition(
//         position => {
//           const latitude =
//             position.coords.latitude;

//           const longitude =
//             position.coords.longitude;

//           /* ONLY LIVE DOT MOVE */
//           setLiveLocation({
//             latitude,
//             longitude,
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
//       Geolocation.clearWatch(watchId);
//     };
//   }, []);

//   /* ---------------- SEARCH PLACE ---------------- */

//   const searchPlace = async (
//     text: string,
//   ) => {
//     setSearchText(text);

//     if (text.length < 2) {
//       setSearchResults([]);
//       return;
//     }

//     try {
//       const response = await fetch(
//         `https://photon.komoot.io/api/?q=${text}&limit=8`,
//       );

//       const data: any =
//         await response.json();

//       setSearchResults(
//         data.features || [],
//       );
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   /* ---------------- SELECT PLACE ---------------- */

//   const selectPlace = (
//     item: any,
//   ) => {
//     const latitude =
//       item.geometry.coordinates[1];

//     const longitude =
//       item.geometry.coordinates[0];

//     const placeName =
//       item.properties.name || '';

//     const city =
//       item.properties.city || '';

//     const state =
//       item.properties.state || '';

//     const country =
//       item.properties.country || '';

//     const fullAddress = `${placeName}, ${city}, ${state}, ${country}`;

//     setLocation({
//       latitude,
//       longitude,
//     });

//     setAddress(fullAddress);

//     setSearchResults([]);

//     setSearchText('');

//     cameraRef.current?.setCamera({
//       centerCoordinate: [
//         longitude,
//         latitude,
//       ],
//       zoomLevel: 16,
//       animationDuration: 1200,
//     });
//   };

//   /* ---------------- GPS BUTTON ---------------- */

//   const moveToCurrentLocation =
//     () => {
//       cameraRef.current?.setCamera({
//         centerCoordinate: [
//           liveLocation.longitude,
//           liveLocation.latitude,
//         ],
//         zoomLevel: 16,
//         animationDuration: 1200,
//       });

//       setLocation(liveLocation);

//       getAddress(
//         liveLocation.latitude,
//         liveLocation.longitude,
//       );
//     };

//   /* ---------------- MAP MOVE ---------------- */

//   const onMapIdle = async () => {
//     try {
//       const center: number[] =
//         await mapRef.current?.getCenter();

//       if (!center) {
//         return;
//       }

//       const longitude =
//         center[0];

//       const latitude =
//         center[1];

//       setLocation({
//         latitude,
//         longitude,
//       });

//       getAddress(
//         latitude,
//         longitude,
//       );
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   /* ---------------- CREATE CIRCLE ---------------- */

//   const createCircle = (
//     center: number[],
//     radiusInKm: number,
//     points: number = 64,
//   ) => {
//     const coords: number[][] =
//       [];

//     for (
//       let i = 0;
//       i < points;
//       i++
//     ) {
//       const angle =
//         (i * 360) / points;

//       const dx =
//         radiusInKm *
//         Math.cos(
//           (angle * Math.PI) / 180,
//         );

//       const dy =
//         radiusInKm *
//         Math.sin(
//           (angle * Math.PI) / 180,
//         );

//       coords.push([
//         center[0] +
//           dx / 111.32,
//         center[1] +
//           dy / 111.32,
//       ]);
//     }

//     coords.push(coords[0]);

//     return coords;
//   };

//   /* ---------------- LIVE LOCATION CIRCLE ---------------- */

//   const circlePolygon = useMemo(() => {
//     return {
//       type: 'Feature',
//       properties: {},
//       geometry: {
//         type: 'Polygon',
//         coordinates: [
//           createCircle(
//             [
//               liveLocation.longitude,
//               liveLocation.latitude,
//             ],
//             0.08,
//           ),
//         ],
//       },
//     };
//   }, [liveLocation]);

//   return (
//     <SafeAreaView style={styles.container}>
//       <StatusBar
//         backgroundColor="#fff"
//         barStyle="dark-content"
//       />

//       {/* MAP */}
//       <MapLibreGL.MapView
//         ref={mapRef}
//         style={styles.map}
//         compassEnabled={false}
//         rotateEnabled={false}
//         logoEnabled={false}
//         attributionEnabled={false}
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         onRegionDidChange={
//           onMapIdle
//         }>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={16}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         {/* LIVE BLUE DOT */}
//         <MapLibreGL.MarkerView
//           id="liveLocation"
//           coordinate={[
//             liveLocation.longitude,
//             liveLocation.latitude,
//           ]}>
//           <View
//             style={
//               styles.liveMarkerOuter
//             }>
//             <View
//               style={
//                 styles.liveMarkerInner
//               }
//             />
//           </View>
//         </MapLibreGL.MarkerView>

//         {/* LIVE CIRCLE */}
//         <MapLibreGL.ShapeSource
//           id="circleSource"
//           shape={circlePolygon as any}>
//           <MapLibreGL.FillLayer
//             id="circleFill"
//             style={{
//               fillColor:
//                 'rgba(0,122,255,0.12)',
//             }}
//           />

//           <MapLibreGL.LineLayer
//             id="circleLine"
//             style={{
//               lineColor:
//                 '#007AFF',
//               lineWidth: 2,
//             }}
//           />
//         </MapLibreGL.ShapeSource>
//       </MapLibreGL.MapView>

//       {/* TOP SEARCH */}
//       <View style={styles.topContainer}>
//         {/* BACK */}
//         <TouchableOpacity
//         onPress={() =>
//             navigation.goBack()
//           }>
          

//           <Icon
//             name="arrow-back"
//             size={24}
//             color="#000"
//           />
//         </TouchableOpacity>

//         {/* SEARCH */}
//         <View style={styles.searchBox}>
//           <Icon
//             name="search"
//             size={22}
//             color="#777"
//           />

//           <TextInput
//             value={searchText}
//             onChangeText={
//               searchPlace
//             }
//             placeholder="Search area or address"
//             placeholderTextColor="#777"
//             style={styles.input}
//           />
//         </View>
//       </View>

//       {/* SEARCH RESULTS */}
//       {searchResults.length >
//         0 && (
//         <View
//           style={
//             styles.resultContainer
//           }>
//           <FlatList
//             data={searchResults}
//             keyboardShouldPersistTaps="handled"
//             keyExtractor={(
//               item,
//               index,
//             ) => index.toString()}
//             renderItem={({item}) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectPlace(item)
//                 }>
//                 <Icon
//                   name="location"
//                   size={20}
//                   color="#ff6600"
//                 />

//                 <Text
//                   numberOfLines={2}
//                   style={
//                     styles.resultText
//                   }>
//                   {
//                     item.properties
//                       ?.name
//                   }
//                   ,
//                   {
//                     item.properties
//                       ?.city
//                   }
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         </View>
//       )}

//       {/* CENTER PIN */}
//       <View
//         pointerEvents="none"
//         style={
//           styles.centerPinContainer
//         }>
//         <View style={styles.pin}>
//           <View
//             style={styles.pinInner}
//           />
//         </View>
//       </View>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={
//           moveToCurrentLocation
//         }>
//         <Icon
//           name="locate"
//           size={24}
//           color="#ff6600"
//         />
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View style={styles.bottomCard}>
//         <Text style={styles.title}>
//           Place the pin at exact
//           delivery location
//         </Text>

//         <View style={styles.locationRow}>
//           <View style={styles.iconBox}>
//             <Icon
//               name="location"
//               size={18}
//               color="#fff"
//             />
//           </View>

//           <View style={{flex: 1}}>
//             <Text
//               style={styles.areaTitle}>
//               Delivery Location
//             </Text>

//             <Text
//               numberOfLines={3}
//               style={styles.address}>
//               {address}
//             </Text>
//           </View>
//         </View>

//         {/* CONFIRM BUTTON */}
//         <TouchableOpacity
//           style={
//             styles.confirmButton
//           }>
//           <Text
//             style={
//               styles.confirmText
//             }>
//             Confirm & Proceed
//           </Text>
//         </TouchableOpacity>
//       </View>
//     </SafeAreaView>
//   );
// };

// export default LocationPickerScreen;

// /* ---------------- STYLES ---------------- */

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     width,
//     height,
//   },

//   topContainer: {
//     position: 'absolute',
//     top: 15,
//     left: 15,
//     right: 15,
//     flexDirection: 'row',
//     alignItems: 'center',
//   },

//   backButton: {
//     width: 52,
//     height: 52,
//     borderRadius: 26,
//     backgroundColor: '#fff',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: 12,
//     elevation: 5,
//   },

//   searchBox: {
//     flex: 1,
//     height: 56,
//     borderRadius: 18,
//     backgroundColor: '#fff',
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingHorizontal: 15,
//     elevation: 5,
//   },

//   input: {
//     flex: 1,
//     marginLeft: 10,
//     color: '#000',
//     fontSize: 16,
//   },

//   resultContainer: {
//     position: 'absolute',
//     top: 85,
//     left: 15,
//     right: 15,
//     maxHeight: 300,
//     backgroundColor: '#fff',
//     borderRadius: 18,
//     elevation: 10,
//   },

//   resultItem: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     padding: 14,
//     borderBottomWidth: 0.5,
//     borderColor: '#ddd',
//   },

//   resultText: {
//     flex: 1,
//     marginLeft: 12,
//     color: '#000',
//   },

//   centerPinContainer: {
//     position: 'absolute',
//     top: '38%',
//     alignSelf: 'center',
//   },

//   pin: {
//     width: 52,
//     height: 52,
//     borderRadius: 26,
//     backgroundColor: '#ff5a00',
//     justifyContent: 'center',
//     alignItems: 'center',
//     elevation: 10,
//   },

//   pinInner: {
//     width: 16,
//     height: 16,
//     borderRadius: 8,
//     backgroundColor: '#fff',
//   },

//   gpsButton: {
//     position: 'absolute',
//     right: 18,
//     bottom: 260,
//     width: 58,
//     height: 58,
//     borderRadius: 29,
//     backgroundColor: '#fff',
//     justifyContent: 'center',
//     alignItems: 'center',
//     elevation: 10,
//   },

//   bottomCard: {
//     position: 'absolute',
//     bottom: 0,
//     left: 0,
//     right: 0,
//     backgroundColor: '#fff',
//     borderTopLeftRadius: 30,
//     borderTopRightRadius: 30,
//     padding: 22,
//   },

//   title: {
//     fontSize: 16,
//     color: '#666',
//     marginBottom: 18,
//   },

//   locationRow: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//   },

//   iconBox: {
//     width: 40,
//     height: 40,
//     borderRadius: 20,
//     backgroundColor: '#ff6600',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: 14,
//   },

//   areaTitle: {
//     fontSize: 22,
//     fontWeight: '700',
//     color: '#000',
//     marginBottom: 8,
//   },

//   address: {
//     fontSize: 15,
//     color: '#666',
//     lineHeight: 22,
//   },

//   confirmButton: {
//     marginTop: 25,
//     height: 58,
//     borderRadius: 16,
//     backgroundColor: '#ff6600',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   confirmText: {
//     color: '#fff',
//     fontSize: 20,
//     fontWeight: '700',
//   },

//   liveMarkerOuter: {
//     width: 40,
//     height: 40,
//     borderRadius: 20,
//     backgroundColor:
//       'rgba(0,122,255,0.20)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   liveMarkerInner: {
//     width: 16,
//     height: 16,
//     borderRadius: 8,
//     backgroundColor: '#007AFF',
//   },
// });























// // LocationPickerScreen.tsx

// import React, {
//   useEffect,
//   useMemo,
//   useRef,
//   useState,
// } from 'react';

// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   SafeAreaView,
//   TextInput,
//   FlatList,
//   PermissionsAndroid,
//   Platform,
//   Dimensions,
//   StatusBar,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import Icon from 'react-native-vector-icons/Ionicons';

// const {width, height} = Dimensions.get('window');

// type SearchItem = {
//   lat: string;
//   lon: string;
//   display_name: string;
// };

// const LocationPickerScreen = () => {
//   const cameraRef =
//     useRef<MapLibreGL.Camera>(null);

//   const mapRef =
//     useRef<MapLibreGL.MapView>(null);

//   const [location, setLocation] =
//     useState<{
//       latitude: number;
//       longitude: number;
//     }>({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   const [address, setAddress] =
//     useState<string>(
//       'Loading address...',
//     );

//   const [searchText, setSearchText] =
//     useState<string>('');

//   const [searchResults, setSearchResults] =
//     useState<SearchItem[]>([]);

//   /* ---------------- LOCATION PERMISSION ---------------- */

//   const requestPermission =
//     async () => {
//       if (Platform.OS === 'android') {
//         const granted =
//           await PermissionsAndroid.request(
//             PermissionsAndroid.PERMISSIONS
//               .ACCESS_FINE_LOCATION,
//           );

//         return (
//           granted ===
//           PermissionsAndroid.RESULTS.GRANTED
//         );
//       }

//       return true;
//     };

//   /* ---------------- GET ADDRESS ---------------- */

//   const getAddress = async (
//     latitude: number,
//     longitude: number,
//   ) => {
//     try {
//       const response = await fetch(
//         `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
//       );

//       const data: any =
//         await response.json();

//       if (data?.display_name) {
//         setAddress(
//           data.display_name,
//         );
//       }
//     } catch (error) {
//       console.log(
//         'Address Error:',
//         error,
//       );
//     }
//   };

//   /* ---------------- CURRENT LOCATION ---------------- */

//   const getCurrentLocation =
//     async () => {
//       const granted =
//         await requestPermission();

//       if (!granted) {
//         return;
//       }

//       Geolocation.getCurrentPosition(
//         position => {
//           const latitude =
//             position.coords.latitude;

//           const longitude =
//             position.coords.longitude;

//           setLocation({
//             latitude,
//             longitude,
//           });

//           getAddress(
//             latitude,
//             longitude,
//           );

//           (
//             cameraRef.current as any
//           )?.setCamera({
//             centerCoordinate: [
//               longitude,
//               latitude,
//             ],
//             zoomLevel: 16,
//             animationDuration: 1200,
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

//   /* ---------------- LIVE LOCATION ---------------- */

//   useEffect(() => {
//     getCurrentLocation();

//     const watchId =
//       Geolocation.watchPosition(
//         position => {
//           const latitude =
//             position.coords.latitude;

//           const longitude =
//             position.coords.longitude;

//           setLocation({
//             latitude,
//             longitude,
//           });

//           getAddress(
//             latitude,
//             longitude,
//           );
//         },
//         error => {
//           console.log(error);
//         },
//         {
//           enableHighAccuracy: true,
//           distanceFilter: 10,
//           interval: 4000,
//           fastestInterval: 3000,
//         },
//       );

//     return () => {
//       Geolocation.clearWatch(watchId);
//     };
//   }, []);

//   /* ---------------- SEARCH PLACE ---------------- */

//   const searchPlace = async (
//     text: string,
//   ) => {
//     setSearchText(text);

//     if (text.length < 2) {
//       setSearchResults([]);
//       return;
//     }

//     try {
//       const response = await fetch(
//         `https://nominatim.openstreetmap.org/search?q=${text}&format=json&addressdetails=1&limit=10`,
//       );

//       const data: SearchItem[] =
//         await response.json();

//       setSearchResults(data);
//     } catch (error) {
//       console.log(
//         'Search Error:',
//         error,
//       );
//     }
//   };

//   /* ---------------- SELECT PLACE ---------------- */

//   const selectPlace = (
//     item: SearchItem,
//   ) => {
//     const latitude = parseFloat(
//       item.lat,
//     );

//     const longitude = parseFloat(
//       item.lon,
//     );

//     setLocation({
//       latitude,
//       longitude,
//     });

//     setAddress(item.display_name);

//     setSearchResults([]);

//     setSearchText('');

//     (
//       cameraRef.current as any
//     )?.setCamera({
//       centerCoordinate: [
//         longitude,
//         latitude,
//       ],
//       zoomLevel: 16,
//       animationDuration: 1000,
//     });
//   };

//   /* ---------------- CREATE CIRCLE ---------------- */

//   const createCircle = (
//     center: number[],
//     radiusInKm: number,
//     points: number = 64,
//   ) => {
//     const coords = [];

//     for (
//       let i = 0;
//       i < points;
//       i++
//     ) {
//       const angle =
//         (i * 360) / points;

//       const dx =
//         radiusInKm *
//         Math.cos(
//           (angle * Math.PI) / 180,
//         );

//       const dy =
//         radiusInKm *
//         Math.sin(
//           (angle * Math.PI) / 180,
//         );

//       coords.push([
//         center[0] +
//           dx / 111.32,
//         center[1] +
//           dy / 111.32,
//       ]);
//     }

//     coords.push(coords[0]);

//     return coords;
//   };

//   /* ---------------- CIRCLE POLYGON ---------------- */

//   const circlePolygon = useMemo(() => {
//     return {
//       type: 'Feature',
//       properties: {},
//       geometry: {
//         type: 'Polygon',
//         coordinates: [
//           createCircle(
//             [
//               location.longitude,
//               location.latitude,
//             ],
//             0.08,
//           ),
//         ],
//       },
//     };
//   }, [location]);

//   /* ---------------- MAP IDLE ---------------- */

//   const onMapIdle = async () => {
//     try {
//       const center = await (
//         mapRef.current as any
//       )?.getCenter();

//       if (!center) {
//         return;
//       }

//       const longitude =
//         center[0];

//       const latitude =
//         center[1];

//       setLocation({
//         latitude,
//         longitude,
//       });

//       getAddress(
//         latitude,
//         longitude,
//       );
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   return (
//     <SafeAreaView style={styles.container}>
//       <StatusBar
//         backgroundColor="#fff"
//         barStyle="dark-content"
//       />

//       {/* MAP */}
//       <MapLibreGL.MapView
//         ref={mapRef}
//         style={styles.map}
//         rotateEnabled={false}
//         compassEnabled={false}
//         logoEnabled={false}
//         attributionEnabled={false}
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         onRegionDidChange={
//           onMapIdle
//         }>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={16}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         {/* LIVE LOCATION */}
//         <MapLibreGL.MarkerView
//           id="liveLocation"
//           coordinate={[
//             location.longitude,
//             location.latitude,
//           ]}>
//           <View
//             style={
//               styles.liveMarkerOuter
//             }>
//             <View
//               style={
//                 styles.liveMarkerInner
//               }
//             />
//           </View>
//         </MapLibreGL.MarkerView>

//         {/* CIRCLE */}
//         <MapLibreGL.ShapeSource
//           id="circleSource"
//           shape={circlePolygon as any}>
//           <MapLibreGL.FillLayer
//             id="circleFill"
//             style={{
//               fillColor:
//                 'rgba(0,122,255,0.12)',
//             }}
//           />

//           <MapLibreGL.LineLayer
//             id="circleLine"
//             style={{
//               lineColor:
//                 '#007AFF',
//               lineWidth: 2,
//             }}
//           />
//         </MapLibreGL.ShapeSource>
//       </MapLibreGL.MapView>

//       {/* TOP SEARCH */}
//       <View style={styles.topContainer}>
//         <TouchableOpacity
//           style={styles.backButton}>
//           <Icon
//             name="arrow-back"
//             size={24}
//             color="#000"
//           />
//         </TouchableOpacity>

//         <View style={styles.searchBox}>
//           <Icon
//             name="search"
//             size={22}
//             color="#777"
//           />

//           <TextInput
//             value={searchText}
//             onChangeText={
//               searchPlace
//             }
//             placeholder="Search area or address"
//             placeholderTextColor="#777"
//             style={styles.input}
//           />
//         </View>
//       </View>

//       {/* SEARCH RESULTS */}
//       {searchResults.length >
//         0 && (
//         <View
//           style={
//             styles.resultContainer
//           }>
//           <FlatList
//             data={searchResults}
//             keyboardShouldPersistTaps="handled"
//             keyExtractor={(
//               item,
//               index,
//             ) => index.toString()}
//             renderItem={({item}) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectPlace(item)
//                 }>
//                 <Icon
//                   name="location"
//                   size={20}
//                   color="#ff6600"
//                 />

//                 <Text
//                   numberOfLines={2}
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
//         </View>
//       )}

//       {/* CENTER PIN */}
//       <View
//         pointerEvents="none"
//         style={
//           styles.centerPinContainer
//         }>
//         <View style={styles.pin}>
//           <View
//             style={styles.pinInner}
//           />
//         </View>
//       </View>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={
//           getCurrentLocation
//         }>
//         <Icon
//           name="locate"
//           size={24}
//           color="#ff6600"
//         />
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View style={styles.bottomCard}>
//         <Text style={styles.title}>
//           Place the pin at exact
//           delivery location
//         </Text>

//         <View style={styles.locationRow}>
//           <View style={styles.iconBox}>
//             <Icon
//               name="location"
//               size={18}
//               color="#fff"
//             />
//           </View>

//           <View style={{flex: 1}}>
//             <Text
//               style={styles.areaTitle}>
//               Current Location
//             </Text>

//             <Text
//               numberOfLines={3}
//               style={styles.address}>
//               {address}
//             </Text>
//           </View>
//         </View>

//         <TouchableOpacity
//           style={
//             styles.confirmButton
//           }>
//           <Text
//             style={
//               styles.confirmText
//             }>
//             Confirm & Proceed
//           </Text>
//         </TouchableOpacity>
//       </View>
//     </SafeAreaView>
//   );
// };

// export default LocationPickerScreen;

// /* ---------------- STYLES ---------------- */

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     width,
//     height,
//   },

//   topContainer: {
//     position: 'absolute',
//     top: 15,
//     left: 15,
//     right: 15,
//     flexDirection: 'row',
//     alignItems: 'center',
//   },

//   backButton: {
//     width: 52,
//     height: 52,
//     borderRadius: 26,
//     backgroundColor: '#fff',
//     justifyContent: 'center',
//     alignItems: 'center',
//     elevation: 6,
//     marginRight: 12,
//   },

//   searchBox: {
//     flex: 1,
//     height: 56,
//     borderRadius: 18,
//     backgroundColor: '#fff',
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingHorizontal: 15,
//     elevation: 6,
//   },

//   input: {
//     flex: 1,
//     marginLeft: 10,
//     color: '#000',
//     fontSize: 16,
//   },

//   resultContainer: {
//     position: 'absolute',
//     top: 85,
//     left: 15,
//     right: 15,
//     backgroundColor: '#fff',
//     borderRadius: 18,
//     maxHeight: 300,
//     elevation: 10,
//   },

//   resultItem: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     padding: 14,
//     borderBottomWidth: 0.5,
//     borderColor: '#ddd',
//   },

//   resultText: {
//     flex: 1,
//     marginLeft: 12,
//     color: '#000',
//   },

//   centerPinContainer: {
//     position: 'absolute',
//     top: '38%',
//     alignSelf: 'center',
//   },

//   pin: {
//     width: 52,
//     height: 52,
//     borderRadius: 26,
//     backgroundColor: '#ff5a00',
//     justifyContent: 'center',
//     alignItems: 'center',
//     elevation: 10,
//   },

//   pinInner: {
//     width: 16,
//     height: 16,
//     borderRadius: 8,
//     backgroundColor: '#fff',
//   },

//   gpsButton: {
//     position: 'absolute',
//     right: 18,
//     bottom: 260,
//     width: 58,
//     height: 58,
//     borderRadius: 29,
//     backgroundColor: '#fff',
//     justifyContent: 'center',
//     alignItems: 'center',
//     elevation: 10,
//   },

//   bottomCard: {
//     position: 'absolute',
//     bottom: 0,
//     left: 0,
//     right: 0,
//     backgroundColor: '#fff',
//     borderTopLeftRadius: 28,
//     borderTopRightRadius: 28,
//     padding: 22,
//   },

//   title: {
//     fontSize: 16,
//     color: '#666',
//     marginBottom: 18,
//   },

//   locationRow: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//   },

//   iconBox: {
//     width: 40,
//     height: 40,
//     borderRadius: 20,
//     backgroundColor: '#ff6600',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: 14,
//   },

//   areaTitle: {
//     fontSize: 22,
//     fontWeight: '700',
//     color: '#000',
//     marginBottom: 8,
//   },

//   address: {
//     fontSize: 15,
//     color: '#666',
//     lineHeight: 22,
//   },

//   confirmButton: {
//     height: 58,
//     borderRadius: 16,
//     backgroundColor: '#ff6600',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginTop: 25,
//   },

//   confirmText: {
//     color: '#fff',
//     fontSize: 20,
//     fontWeight: '700',
//   },

//   liveMarkerOuter: {
//     width: 40,
//     height: 40,
//     borderRadius: 20,
//     backgroundColor:
//       'rgba(0,122,255,0.2)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   liveMarkerInner: {
//     width: 16,
//     height: 16,
//     borderRadius: 8,
//     backgroundColor: '#007AFF',
//   },
// });























// // LocationPickerScreen.tsx

// import React, {
//   useEffect,
//   useRef,
//   useState,
//   useMemo,
// } from 'react';

// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   SafeAreaView,
//   TextInput,
//   FlatList,
//   PermissionsAndroid,
//   Platform,
//   Dimensions,
//   StatusBar,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import Icon from 'react-native-vector-icons/Ionicons';

// const {width, height} = Dimensions.get('window');

// const LocationPickerScreen = () => {
//   const cameraRef = useRef(null);

//   const mapRef = useRef(null);

//   const [location, setLocation] =
//     useState({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   const [address, setAddress] =
//     useState('Loading address...');

//   const [searchText, setSearchText] =
//     useState('');

//   const [searchResults, setSearchResults] =
//     useState([]);

//   /* ---------------- REQUEST PERMISSION ---------------- */

//   const requestPermission =
//     async () => {
//       if (Platform.OS === 'android') {
//         const granted =
//           await PermissionsAndroid.request(
//             PermissionsAndroid.PERMISSIONS
//               .ACCESS_FINE_LOCATION,
//           );

//         return (
//           granted ===
//           PermissionsAndroid.RESULTS.GRANTED
//         );
//       }

//       return true;
//     };

//   /* ---------------- GET ADDRESS ---------------- */

//   const getAddress = async (
//     latitude: number,
//     longitude: number,
//   ) => {
//     try {
//       const response = await fetch(
//         `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
//       );

//       const data =
//         await response.json();

//       if (data?.display_name) {
//         setAddress(
//           data.display_name,
//         );
//       }
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   /* ---------------- CURRENT LOCATION ---------------- */

//   const getCurrentLocation =
//     async () => {
//       const granted =
//         await requestPermission();

//       if (!granted) {
//         return;
//       }

//       Geolocation.getCurrentPosition(
//         position => {
//           const latitude =
//             position.coords.latitude;

//           const longitude =
//             position.coords.longitude;

//           setLocation({
//             latitude,
//             longitude,
//           });

//           getAddress(
//             latitude,
//             longitude,
//           );

//           cameraRef.current?.setCamera({
//             centerCoordinate: [
//               longitude,
//               latitude,
//             ],
//             zoomLevel: 16,
//             animationDuration: 1200,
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

//   /* ---------------- LIVE LOCATION ---------------- */

//   useEffect(() => {
//     getCurrentLocation();

//     const watchId =
//       Geolocation.watchPosition(
//         position => {
//           const latitude =
//             position.coords.latitude;

//           const longitude =
//             position.coords.longitude;

//           setLocation({
//             latitude,
//             longitude,
//           });

//           getAddress(
//             latitude,
//             longitude,
//           );
//         },
//         error => {
//           console.log(error);
//         },
//         {
//           enableHighAccuracy: true,
//           distanceFilter: 10,
//           interval: 4000,
//           fastestInterval: 3000,
//         },
//       );

//     return () => {
//       Geolocation.clearWatch(watchId);
//     };
//   }, []);

//   /* ---------------- SEARCH PLACE ---------------- */

//   const searchPlace = async (
//     text: string,
//   ) => {
//     setSearchText(text);

//     if (text.length < 2) {
//       setSearchResults([]);
//       return;
//     }

//     try {
//       const response = await fetch(
//         `https://nominatim.openstreetmap.org/search?q=${text}&format=json&addressdetails=1&limit=10`,
//       );

//       const data =
//         await response.json();

//       setSearchResults(data);
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   /* ---------------- SELECT PLACE ---------------- */

//   const selectPlace = item => {
//     const latitude = parseFloat(
//       item.lat,
//     );

//     const longitude = parseFloat(
//       item.lon,
//     );

//     setLocation({
//       latitude,
//       longitude,
//     });

//     setAddress(item.display_name);

//     setSearchResults([]);

//     setSearchText('');

//     cameraRef.current?.setCamera({
//       centerCoordinate: [
//         longitude,
//         latitude,
//       ],
//       zoomLevel: 16,
//       animationDuration: 1000,
//     });
//   };

//   /* ---------------- CIRCULAR POLYGON ---------------- */

//   const createCircle = (
//     center,
//     radiusInKm,
//     points = 64,
//   ) => {
//     const coords = [];

//     for (
//       let i = 0;
//       i < points;
//       i++
//     ) {
//       const angle =
//         (i * 360) / points;

//       const dx =
//         radiusInKm *
//         Math.cos(
//           (angle * Math.PI) / 180,
//         );

//       const dy =
//         radiusInKm *
//         Math.sin(
//           (angle * Math.PI) / 180,
//         );

//       coords.push([
//         center[0] +
//           dx / 111.32,
//         center[1] +
//           dy / 111.32,
//       ]);
//     }

//     coords.push(coords[0]);

//     return coords;
//   };

//   const circlePolygon = useMemo(
//     () => ({
//       type: 'Feature',
//       geometry: {
//         type: 'Polygon',
//         coordinates: [
//           createCircle(
//             [
//               location.longitude,
//               location.latitude,
//             ],
//             0.08,
//           ),
//         ],
//       },
//     }),
//     [location],
//   );

//   /* ---------------- MAP MOVE ADDRESS UPDATE ---------------- */

//   const onMapIdle = async () => {
//     const center =
//       await mapRef.current?.getCenter();

//     if (!center) {
//       return;
//     }

//     const longitude = center[0];

//     const latitude = center[1];

//     setLocation({
//       latitude,
//       longitude,
//     });

//     getAddress(
//       latitude,
//       longitude,
//     );
//   };

//   return (
//     <SafeAreaView style={styles.container}>
//       <StatusBar
//         backgroundColor="#fff"
//         barStyle="dark-content"
//       />

//       {/* MAP */}
//       <MapLibreGL.MapView
//         ref={mapRef}
//         style={styles.map}
//         rotateEnabled={false}
//         compassEnabled={false}
//         logoEnabled={false}
//         attributionEnabled={false}
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         onRegionDidChange={
//           onMapIdle
//         }>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={16}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         {/* LIVE LOCATION */}
//         <MapLibreGL.MarkerView
//           id="liveLocation"
//           coordinate={[
//             location.longitude,
//             location.latitude,
//           ]}>
//           <View
//             style={
//               styles.liveMarkerOuter
//             }>
//             <View
//               style={
//                 styles.liveMarkerInner
//               }
//             />
//           </View>
//         </MapLibreGL.MarkerView>

//         {/* CIRCLE */}
//         <MapLibreGL.ShapeSource
//           id="circleSource"
//           shape={circlePolygon}>
//           <MapLibreGL.FillLayer
//             id="circleFill"
//             style={{
//               fillColor:
//                 'rgba(0,122,255,0.12)',
//             }}
//           />

//           <MapLibreGL.LineLayer
//             id="circleLine"
//             style={{
//               lineColor:
//                 '#007AFF',
//               lineWidth: 2,
//             }}
//           />
//         </MapLibreGL.ShapeSource>
//       </MapLibreGL.MapView>

//       {/* SEARCH BAR */}
//       <View style={styles.topContainer}>
//         <TouchableOpacity
//           style={styles.backButton}>
//           <Icon
//             name="arrow-back"
//             size={24}
//             color="#000"
//           />
//         </TouchableOpacity>

//         <View style={styles.searchBox}>
//           <Icon
//             name="search"
//             size={22}
//             color="#777"
//           />

//           <TextInput
//             value={searchText}
//             onChangeText={searchPlace}
//             placeholder="Search area or address"
//             placeholderTextColor="#777"
//             style={styles.input}
//           />
//         </View>
//       </View>

//       {/* SEARCH RESULTS */}
//       {searchResults.length >
//         0 && (
//         <View
//           style={
//             styles.resultContainer
//           }>
//           <FlatList
//             data={searchResults}
//             keyboardShouldPersistTaps="handled"
//             keyExtractor={(
//               item,
//               index,
//             ) => index.toString()}
//             renderItem={({item}) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectPlace(item)
//                 }>
//                 <Icon
//                   name="location"
//                   size={20}
//                   color="#ff6600"
//                 />

//                 <Text
//                   numberOfLines={2}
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
//         </View>
//       )}

//       {/* CENTER PIN */}
//       <View
//         pointerEvents="none"
//         style={
//           styles.centerPinContainer
//         }>
//         <View style={styles.pin}>
//           <View
//             style={styles.pinInner}
//           />
//         </View>
//       </View>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={
//           getCurrentLocation
//         }>
//         <Icon
//           name="locate"
//           size={24}
//           color="#ff6600"
//         />
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View style={styles.bottomCard}>
//         <Text style={styles.title}>
//           Place the pin at exact
//           delivery location
//         </Text>

//         <View style={styles.locationRow}>
//           <View style={styles.iconBox}>
//             <Icon
//               name="location"
//               size={18}
//               color="#fff"
//             />
//           </View>

//           <View style={{flex: 1}}>
//             <Text
//               style={styles.areaTitle}>
//               Current Location
//             </Text>

//             <Text
//               numberOfLines={3}
//               style={styles.address}>
//               {address}
//             </Text>
//           </View>
//         </View>

//         <TouchableOpacity
//           style={
//             styles.confirmButton
//           }>
//           <Text
//             style={
//               styles.confirmText
//             }>
//             Confirm & Proceed
//           </Text>
//         </TouchableOpacity>
//       </View>
//     </SafeAreaView>
//   );
// };

// export default LocationPickerScreen;

// /* ---------------- STYLES ---------------- */

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     width,
//     height,
//   },

//   topContainer: {
//     position: 'absolute',
//     top: 15,
//     left: 15,
//     right: 15,
//     flexDirection: 'row',
//     alignItems: 'center',
//   },

//   backButton: {
//     width: 52,
//     height: 52,
//     borderRadius: 26,
//     backgroundColor: '#fff',
//     justifyContent: 'center',
//     alignItems: 'center',
//     elevation: 6,
//     marginRight: 12,
//   },

//   searchBox: {
//     flex: 1,
//     height: 56,
//     borderRadius: 18,
//     backgroundColor: '#fff',
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingHorizontal: 15,
//     elevation: 6,
//   },

//   input: {
//     flex: 1,
//     marginLeft: 10,
//     color: '#000',
//     fontSize: 16,
//   },

//   resultContainer: {
//     position: 'absolute',
//     top: 85,
//     left: 15,
//     right: 15,
//     maxHeight: 300,
//     backgroundColor: '#fff',
//     borderRadius: 18,
//     elevation: 10,
//   },

//   resultItem: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     padding: 14,
//     borderBottomWidth: 0.5,
//     borderColor: '#ddd',
//   },

//   resultText: {
//     flex: 1,
//     marginLeft: 12,
//     color: '#000',
//   },

//   centerPinContainer: {
//     position: 'absolute',
//     top: '38%',
//     alignSelf: 'center',
//   },

//   pin: {
//     width: 52,
//     height: 52,
//     borderRadius: 26,
//     backgroundColor: '#ff5a00',
//     justifyContent: 'center',
//     alignItems: 'center',
//     elevation: 10,
//   },

//   pinInner: {
//     width: 16,
//     height: 16,
//     borderRadius: 8,
//     backgroundColor: '#fff',
//   },

//   gpsButton: {
//     position: 'absolute',
//     right: 18,
//     bottom: 260,
//     width: 58,
//     height: 58,
//     borderRadius: 29,
//     backgroundColor: '#fff',
//     justifyContent: 'center',
//     alignItems: 'center',
//     elevation: 10,
//   },

//   bottomCard: {
//     position: 'absolute',
//     bottom: 0,
//     left: 0,
//     right: 0,
//     backgroundColor: '#fff',
//     borderTopLeftRadius: 28,
//     borderTopRightRadius: 28,
//     padding: 22,
//   },

//   title: {
//     fontSize: 16,
//     color: '#666',
//     marginBottom: 18,
//   },

//   locationRow: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//   },

//   iconBox: {
//     width: 40,
//     height: 40,
//     borderRadius: 20,
//     backgroundColor: '#ff6600',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: 14,
//   },

//   areaTitle: {
//     fontSize: 22,
//     fontWeight: '700',
//     color: '#000',
//     marginBottom: 8,
//   },

//   address: {
//     fontSize: 15,
//     color: '#666',
//     lineHeight: 22,
//   },

//   confirmButton: {
//     height: 58,
//     borderRadius: 16,
//     backgroundColor: '#ff6600',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginTop: 25,
//   },

//   confirmText: {
//     color: '#fff',
//     fontSize: 20,
//     fontWeight: '700',
//   },

//   liveMarkerOuter: {
//     width: 40,
//     height: 40,
//     borderRadius: 20,
//     backgroundColor:
//       'rgba(0,122,255,0.2)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   liveMarkerInner: {
//     width: 16,
//     height: 16,
//     borderRadius: 8,
//     backgroundColor: '#007AFF',
//   },
// });



































// // LocationPickerScreen.tsx

// import React, {
//   useEffect,
//   useRef,
//   useState,
//   useMemo,
// } from 'react';

// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   SafeAreaView,
//   TextInput,
//   FlatList,
//   PermissionsAndroid,
//   Platform,
//   Dimensions,
//   StatusBar,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Geolocation from 'react-native-geolocation-service';

// import Icon from 'react-native-vector-icons/Ionicons';

// const {width, height} = Dimensions.get('window');

// const LocationPickerScreen = () => {
//   const cameraRef = useRef(null);

//   const [location, setLocation] =
//     useState({
//       latitude: 22.5726,
//       longitude: 88.3639,
//     });

//   const [address, setAddress] =
//     useState('');

//   const [searchText, setSearchText] =
//     useState('');

//   const [searchResults, setSearchResults] =
//     useState([]);

//   /* -------------------- PERMISSION -------------------- */

//   const requestLocationPermission =
//     async () => {
//       if (Platform.OS === 'android') {
//         const granted =
//           await PermissionsAndroid.request(
//             PermissionsAndroid.PERMISSIONS
//               .ACCESS_FINE_LOCATION,
//           );

//         return (
//           granted ===
//           PermissionsAndroid.RESULTS.GRANTED
//         );
//       }

//       return true;
//     };

//   /* -------------------- GET ADDRESS -------------------- */

//   const getAddressFromCoordinates =
//     async (
//       latitude: number,
//       longitude: number,
//     ) => {
//       try {
//         const response = await fetch(
//           `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
//         );

//         const data =
//           await response.json();

//         if (data?.display_name) {
//           setAddress(
//             data.display_name,
//           );
//         }
//       } catch (error) {
//         console.log(error);
//       }
//     };

//   /* -------------------- CURRENT LOCATION -------------------- */

//   const getCurrentLocation =
//     async () => {
//       const hasPermission =
//         await requestLocationPermission();

//       if (!hasPermission) {
//         return;
//       }

//       Geolocation.getCurrentPosition(
//         position => {
//           const latitude =
//             position.coords.latitude;

//           const longitude =
//             position.coords.longitude;

//           setLocation({
//             latitude,
//             longitude,
//           });

//           cameraRef.current?.setCamera({
//             centerCoordinate: [
//               longitude,
//               latitude,
//             ],
//             zoomLevel: 16,
//             animationDuration: 1000,
//           });

//           getAddressFromCoordinates(
//             latitude,
//             longitude,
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

//   /* -------------------- LIVE LOCATION -------------------- */

//   useEffect(() => {
//     getCurrentLocation();

//     const watchId =
//       Geolocation.watchPosition(
//         position => {
//           const latitude =
//             position.coords.latitude;

//           const longitude =
//             position.coords.longitude;

//           setLocation(prev => {
//             if (
//               prev.latitude === latitude &&
//               prev.longitude === longitude
//             ) {
//               return prev;
//             }

//             return {
//               latitude,
//               longitude,
//             };
//           });
//         },
//         error => {
//           console.log(error);
//         },
//         {
//           enableHighAccuracy: true,
//           distanceFilter: 10,
//           interval: 5000,
//           fastestInterval: 3000,
//         },
//       );

//     return () => {
//       Geolocation.clearWatch(watchId);
//     };
//   }, []);

//   /* -------------------- SEARCH -------------------- */

//   const searchPlace = async (
//     text: string,
//   ) => {
//     setSearchText(text);

//     if (text.length < 2) {
//       setSearchResults([]);
//       return;
//     }

//     try {
//       const response = await fetch(
//         `https://nominatim.openstreetmap.org/search?q=${text}&format=json`,
//       );

//       const data =
//         await response.json();

//       setSearchResults(data);
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   /* -------------------- SELECT SEARCH PLACE -------------------- */

//   const selectPlace = item => {
//     const latitude = parseFloat(
//       item.lat,
//     );

//     const longitude = parseFloat(
//       item.lon,
//     );

//     setLocation({
//       latitude,
//       longitude,
//     });

//     setAddress(item.display_name);

//     setSearchResults([]);

//     setSearchText('');

//     cameraRef.current?.setCamera({
//       centerCoordinate: [
//         longitude,
//         latitude,
//       ],
//       zoomLevel: 16,
//       animationDuration: 1000,
//     });
//   };

//   /* -------------------- POLYGON -------------------- */

//   const polygonCoords = useMemo(
//     () => [
//       [
//         [
//           location.longitude - 0.001,
//           location.latitude - 0.001,
//         ],
//         [
//           location.longitude + 0.001,
//           location.latitude - 0.001,
//         ],
//         [
//           location.longitude + 0.001,
//           location.latitude + 0.001,
//         ],
//         [
//           location.longitude - 0.001,
//           location.latitude + 0.001,
//         ],
//         [
//           location.longitude - 0.001,
//           location.latitude - 0.001,
//         ],
//       ],
//     ],
//     [location],
//   );

//   /* -------------------- MAP MOVE -------------------- */

//   const onMapIdle = async e => {
//     const coords =
//       e.geometry.coordinates;

//     const longitude = coords[0];

//     const latitude = coords[1];

//     setLocation({
//       latitude,
//       longitude,
//     });

//     getAddressFromCoordinates(
//       latitude,
//       longitude,
//     );
//   };

//   return (
//     <SafeAreaView style={styles.container}>
//       <StatusBar
//         backgroundColor="#fff"
//         barStyle="dark-content"
//       />

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         rotateEnabled={false}
//         compassEnabled={false}
//         logoEnabled={false}
//         attributionEnabled={false}
//         mapStyle="https://tiles.openfreemap.org/styles/liberty"
//         onRegionDidChange={onMapIdle}>

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={16}
//           centerCoordinate={[
//             location.longitude,
//             location.latitude,
//           ]}
//         />

//         {/* LIVE LOCATION */}
//         <MapLibreGL.MarkerView
//           id="liveLocation"
//           coordinate={[
//             location.longitude,
//             location.latitude,
//           ]}>
//           <View style={styles.liveMarker}>
//             <View style={styles.liveDot} />
//           </View>
//         </MapLibreGL.MarkerView>

//         {/* POLYGON */}
//         <MapLibreGL.ShapeSource
//           id="polygonSource"
//           shape={{
//             type: 'Feature',
//             geometry: {
//               type: 'Polygon',
//               coordinates:
//                 polygonCoords,
//             },
//           }}>
//           <MapLibreGL.FillLayer
//             id="polygonFill"
//             style={{
//               fillColor:
//                 'rgba(0,122,255,0.15)',
//             }}
//           />

//           <MapLibreGL.LineLayer
//             id="polygonLine"
//             style={{
//               lineColor: '#007AFF',
//               lineWidth: 2,
//             }}
//           />
//         </MapLibreGL.ShapeSource>
//       </MapLibreGL.MapView>

//       {/* SEARCH BAR */}
//       <View style={styles.searchWrapper}>
//         <TouchableOpacity
//           style={styles.backBtn}>
//           <Icon
//             name="arrow-back"
//             size={24}
//             color="#000"
//           />
//         </TouchableOpacity>

//         <View style={styles.searchBox}>
//           <Icon
//             name="search"
//             size={20}
//             color="#666"
//           />

//           <TextInput
//             value={searchText}
//             onChangeText={searchPlace}
//             placeholder="Search place"
//             placeholderTextColor="#777"
//             style={styles.input}
//           />
//         </View>
//       </View>

//       {/* SEARCH LIST */}
//       {searchResults.length > 0 && (
//         <View style={styles.resultContainer}>
//           <FlatList
//             data={searchResults}
//             keyExtractor={(
//               item,
//               index,
//             ) => index.toString()}
//             renderItem={({item}) => (
//               <TouchableOpacity
//                 style={
//                   styles.resultItem
//                 }
//                 onPress={() =>
//                   selectPlace(item)
//                 }>
//                 <Icon
//                   name="location"
//                   size={20}
//                   color="#ff6600"
//                 />

//                 <Text
//                   numberOfLines={2}
//                   style={
//                     styles.resultText
//                   }>
//                   {item.display_name}
//                 </Text>
//               </TouchableOpacity>
//             )}
//           />
//         </View>
//       )}

//       {/* CENTER PIN */}
//       <View
//         pointerEvents="none"
//         style={
//           styles.centerPinContainer
//         }>
//         <View style={styles.pin}>
//           <View
//             style={styles.pinInner}
//           />
//         </View>
//       </View>

//       {/* GPS BUTTON */}
//       <TouchableOpacity
//         style={styles.gpsButton}
//         onPress={
//           getCurrentLocation
//         }>
//         <Icon
//           name="locate"
//           size={24}
//           color="#ff6600"
//         />
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View style={styles.bottomCard}>
//         <Text style={styles.title}>
//           Place the pin at exact
//           delivery location
//         </Text>

//         <View style={styles.row}>
//           <View style={styles.iconBox}>
//             <Icon
//               name="location"
//               size={18}
//               color="#fff"
//             />
//           </View>

//           <View style={{flex: 1}}>
//             <Text
//               style={styles.area}>
//               Delivery Location
//             </Text>

//             <Text
//               style={styles.address}>
//               {address ||
//                 'Loading address...'}
//             </Text>
//           </View>
//         </View>

//         <TouchableOpacity
//           style={
//             styles.confirmBtn
//           }>
//           <Text
//             style={
//               styles.confirmText
//             }>
//             Confirm & Proceed
//           </Text>
//         </TouchableOpacity>
//       </View>
//     </SafeAreaView>
//   );
// };

// export default LocationPickerScreen;

// /* -------------------- STYLES -------------------- */

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },

//   map: {
//     width: width,
//     height: height,
//   },

//   searchWrapper: {
//     position: 'absolute',
//     top: 15,
//     left: 15,
//     right: 15,
//     flexDirection: 'row',
//     alignItems: 'center',
//   },

//   backBtn: {
//     width: 52,
//     height: 52,
//     borderRadius: 26,
//     backgroundColor: '#fff',
//     justifyContent: 'center',
//     alignItems: 'center',
//     elevation: 5,
//     marginRight: 10,
//   },

//   searchBox: {
//     flex: 1,
//     height: 55,
//     borderRadius: 18,
//     backgroundColor: '#fff',
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingHorizontal: 15,
//     elevation: 5,
//   },

//   input: {
//     flex: 1,
//     marginLeft: 10,
//     fontSize: 16,
//     color: '#000',
//   },

//   resultContainer: {
//     position: 'absolute',
//     top: 85,
//     left: 15,
//     right: 15,
//     backgroundColor: '#fff',
//     borderRadius: 15,
//     maxHeight: 300,
//     elevation: 10,
//   },

//   resultItem: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     padding: 15,
//     borderBottomWidth: 0.5,
//     borderColor: '#ddd',
//   },

//   resultText: {
//     flex: 1,
//     marginLeft: 10,
//     color: '#000',
//   },

//   centerPinContainer: {
//     position: 'absolute',
//     top: '38%',
//     alignSelf: 'center',
//   },

//   pin: {
//     width: 50,
//     height: 50,
//     borderRadius: 25,
//     backgroundColor: '#ff5a00',
//     justifyContent: 'center',
//     alignItems: 'center',
//     elevation: 10,
//   },

//   pinInner: {
//     width: 16,
//     height: 16,
//     borderRadius: 8,
//     backgroundColor: '#fff',
//   },

//   gpsButton: {
//     position: 'absolute',
//     right: 20,
//     bottom: 250,
//     width: 55,
//     height: 55,
//     borderRadius: 28,
//     backgroundColor: '#fff',
//     justifyContent: 'center',
//     alignItems: 'center',
//     elevation: 8,
//   },

//   bottomCard: {
//     position: 'absolute',
//     bottom: 0,
//     left: 0,
//     right: 0,
//     backgroundColor: '#fff',
//     borderTopLeftRadius: 30,
//     borderTopRightRadius: 30,
//     padding: 22,
//   },

//   title: {
//     fontSize: 16,
//     color: '#666',
//     marginBottom: 20,
//   },

//   row: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//   },

//   iconBox: {
//     width: 40,
//     height: 40,
//     borderRadius: 20,
//     backgroundColor: '#ff6600',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: 14,
//   },

//   area: {
//     fontSize: 20,
//     fontWeight: '700',
//     color: '#000',
//     marginBottom: 8,
//   },

//   address: {
//     fontSize: 15,
//     color: '#666',
//     lineHeight: 22,
//   },

//   confirmBtn: {
//     marginTop: 25,
//     height: 58,
//     borderRadius: 16,
//     backgroundColor: '#ff6600',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   confirmText: {
//     fontSize: 20,
//     fontWeight: '700',
//     color: '#fff',
//   },

//   liveMarker: {
//     width: 40,
//     height: 40,
//     borderRadius: 20,
//     backgroundColor:
//       'rgba(0,122,255,0.2)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   liveDot: {
//     width: 16,
//     height: 16,
//     borderRadius: 8,
//     backgroundColor: '#007AFF',
//   },
// });





























// // LocationPickerScreen.tsx

// import React from 'react';

// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   TextInput,
//   SafeAreaView,
//   Dimensions,
//   StatusBar,
// } from 'react-native';

// import MapLibreGL from '@maplibre/maplibre-react-native';

// import Icon from 'react-native-vector-icons/Ionicons';

// const {width, height} = Dimensions.get('window');

// const LocationPickerScreen = () => {
//   return (
//     <SafeAreaView style={styles.container}>
//       <StatusBar
//         backgroundColor="#ffffff"
//         barStyle="dark-content"
//       />

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         compassEnabled={false}
//         rotateEnabled={false}
//         logoEnabled={false}
//         attributionEnabled={false}
//         mapStyle="https://tiles.openfreemap.org/styles/liberty">

//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           zoomLevel={16}
//           centerCoordinate={[
//             88.4337,
//             22.5797,
//           ]}
//         />

//         {/* BLUE CURRENT LOCATION DOT */}
//         <MapLibreGL.PointAnnotation
//           id="currentLocation"
//           coordinate={[
//             88.4337,
//             22.5797,
//           ]}>
//           <View style={styles.blueDotOuter}>
//             <View style={styles.blueDotInner} />
//           </View>
//         </MapLibreGL.PointAnnotation>
//       </MapLibreGL.MapView>

//       {/* TOP SEARCH SECTION */}
//       <View style={styles.topContainer}>
//         {/* BACK BUTTON */}
//         <TouchableOpacity style={styles.backButton}>
//           <Icon
//             name="arrow-back"
//             size={26}
//             color="#000"
//           />
//         </TouchableOpacity>

//         {/* SEARCH BAR */}
//         <View style={styles.searchContainer}>
//           <TextInput
//             placeholder="Search an area or address"
//             placeholderTextColor="#777"
//             style={styles.searchInput}
//           />

//           <Icon
//             name="search"
//             size={24}
//             color="#555"
//           />
//         </View>
//       </View>

//       {/* CENTER PIN */}
//       <View pointerEvents="none" style={styles.centerPinContainer}>
//         <View style={styles.pinShadow} />

//         <View style={styles.pin}>
//           <View style={styles.pinInner} />
//         </View>
//       </View>

//       {/* CURRENT LOCATION BUTTON */}
//       <TouchableOpacity style={styles.locationButton}>
//         <Icon
//           name="locate"
//           size={22}
//           color="#ff6600"
//         />

//         <Text style={styles.locationButtonText}>
//           Current location
//         </Text>
//       </TouchableOpacity>

//       {/* BOTTOM CARD */}
//       <View style={styles.bottomCard}>
//         <Text style={styles.deliveryText}>
//           Place the pin at exact delivery
//           location
//         </Text>

//         {/* LOCATION ROW */}
//         <View style={styles.locationRow}>
//           <View style={styles.locationIcon}>
//             <Icon
//               name="location"
//               size={18}
//               color="#fff"
//             />
//           </View>

//           <View style={{flex: 1}}>
//             <Text style={styles.areaTitle}>
//               EN Block
//             </Text>

//             <Text style={styles.address}>
//               EN Block, Sector V,
//               Bidhannagar, Kolkata,
//               West Bengal 700091, India
//             </Text>
//           </View>
//         </View>

//         {/* BUTTON */}
//         <TouchableOpacity style={styles.confirmButton}>
//           <Text style={styles.confirmText}>
//             Confirm & proceed
//           </Text>
//         </TouchableOpacity>
//       </View>
//     </SafeAreaView>
//   );
// };

// export default LocationPickerScreen;

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#fff',
//   },

//   map: {
//     width: width,
//     height: height,
//   },

//   /* TOP AREA */

//   topContainer: {
//     position: 'absolute',
//     top: 15,
//     left: 15,
//     right: 15,
//     flexDirection: 'row',
//     alignItems: 'center',
//   },

//   backButton: {
//     width: 52,
//     height: 52,
//     borderRadius: 26,
//     backgroundColor: '#fff',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: 12,
//     elevation: 5,
//   },

//   searchContainer: {
//     flex: 1,
//     height: 56,
//     borderRadius: 18,
//     backgroundColor: '#fff',
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingHorizontal: 18,
//     elevation: 5,
//   },

//   searchInput: {
//     flex: 1,
//     fontSize: 17,
//     color: '#000',
//   },

//   /* CENTER PIN */

//   centerPinContainer: {
//     position: 'absolute',
//     top: '37%',
//     alignSelf: 'center',
//     alignItems: 'center',
//   },

//   pinShadow: {
//     width: 28,
//     height: 10,
//     borderRadius: 20,
//     backgroundColor: 'rgba(0,0,0,0.25)',
//     marginTop: 40,
//     position: 'absolute',
//   },

//   pin: {
//     width: 50,
//     height: 50,
//     borderRadius: 25,
//     backgroundColor: '#ff5a00',
//     justifyContent: 'center',
//     alignItems: 'center',
//     elevation: 10,
//   },

//   pinInner: {
//     width: 16,
//     height: 16,
//     borderRadius: 8,
//     backgroundColor: '#fff',
//   },

//   /* BLUE DOT */

//   blueDotOuter: {
//     width: 26,
//     height: 26,
//     borderRadius: 13,
//     backgroundColor: 'rgba(0,122,255,0.25)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   blueDotInner: {
//     width: 14,
//     height: 14,
//     borderRadius: 7,
//     backgroundColor: '#007AFF',
//   },

//   /* LOCATION BUTTON */

//   locationButton: {
//     position: 'absolute',
//     bottom: 250,
//     alignSelf: 'center',
//     backgroundColor: '#fff',
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingHorizontal: 24,
//     paddingVertical: 14,
//     borderRadius: 18,
//     elevation: 6,
//   },

//   locationButtonText: {
//     fontSize: 18,
//     fontWeight: '600',
//     color: '#555',
//     marginLeft: 10,
//   },

//   /* BOTTOM CARD */

//   bottomCard: {
//     position: 'absolute',
//     bottom: 0,
//     left: 0,
//     right: 0,
//     backgroundColor: '#fff',
//     borderTopLeftRadius: 30,
//     borderTopRightRadius: 30,
//     padding: 22,
//     elevation: 15,
//   },

//   deliveryText: {
//     fontSize: 16,
//     color: '#777',
//     marginBottom: 20,
//   },

//   locationRow: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//   },

//   locationIcon: {
//     width: 38,
//     height: 38,
//     borderRadius: 19,
//     backgroundColor: '#ff6600',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: 14,
//     marginTop: 3,
//   },

//   areaTitle: {
//     fontSize: 22,
//     fontWeight: '700',
//     color: '#000',
//     marginBottom: 6,
//   },

//   address: {
//     fontSize: 16,
//     color: '#666',
//     lineHeight: 24,
//   },

//   /* BUTTON */

//   confirmButton: {
//     height: 62,
//     backgroundColor: '#ff6600',
//     borderRadius: 18,
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginTop: 28,
//   },

//   confirmText: {
//     color: '#fff',
//     fontSize: 22,
//     fontWeight: '700',
//   },
// });