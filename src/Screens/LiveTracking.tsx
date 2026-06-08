// MapScreen.tsx

import React, { useEffect, useRef, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  PermissionsAndroid,
  Platform,
  Image,
  StatusBar,
  Alert,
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

  const riderIntervalRef = useRef<any>(null);

  // =========================================
  // USER LOCATION
  // =========================================

  const [userLocation, setUserLocation] = useState<LocationType | null>(null);

  // =========================================
  // RIDER LOCATION
  // HOWRAH STATION
  // =========================================

  const [riderLocation, setRiderLocation] = useState<LocationType>({
    latitude: 22.5836,
    longitude: 88.3426,
  });

  // =========================================
  // ROUTE
  // =========================================

  const [routeCoordinates, setRouteCoordinates] = useState<any[]>([]);

  const [distance, setDistance] = useState(0);

  const [duration, setDuration] = useState(0);

  const [deliveryStatus, setDeliveryStatus] = useState(
    'Rider Started From Howrah Station',
  );

  // =========================================
  // INITIAL LOAD
  // =========================================

  useEffect(() => {
    requestLocationPermission();

    return () => {
      if (riderIntervalRef.current) {
        clearInterval(riderIntervalRef.current);
      }
    };
  }, []);

  // =========================================
  // START DELIVERY
  // =========================================

  useEffect(() => {
    if (userLocation) {
      createRouteAndStartRide();
    }
  }, [userLocation]);

  // =========================================
  // LOCATION PERMISSION
  // =========================================

  const requestLocationPermission = async () => {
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

  // =========================================
  // USER CURRENT LOCATION
  // =========================================

  const getCurrentLocation = () => {
    Geolocation.getCurrentPosition(
      position => {
        const lat = position.coords.latitude;

        const lng = position.coords.longitude;

        const current = {
          latitude: lat,
          longitude: lng,
        };

        setUserLocation(current);

        // CAMERA
        cameraRef.current?.setCamera({
          centerCoordinate: [lng, lat],
          zoomLevel: 13,
          animationDuration: 2000,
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

  // =========================================
  // CREATE ROUTE
  // =========================================

  const createRouteAndStartRide = async () => {
    try {
      if (!userLocation) {
        return;
      }

      const url =
        `https://router.project-osrm.org/route/v1/driving/` +
        `${riderLocation.longitude},${riderLocation.latitude};` +
        `${userLocation.longitude},${userLocation.latitude}` +
        `?overview=full&geometries=geojson`;

      const response = await axios.get(url);

      const route = response?.data?.routes?.[0];

      if (!route) {
        console.log('No Route Found');
        return;
      }

      const coordinates = route.geometry.coordinates;

      if (!coordinates?.length) {
        console.log('Coordinates Empty');
        return;
      }

      // FULL ROUTE
      setRouteCoordinates(coordinates);

      // DISTANCE
      setDistance(route.distance / 1000);

      // DURATION
      setDuration(route.duration / 60);

      // START RIDER
      moveRiderOnRoute(coordinates);
    } catch (error) {
      console.log('ROUTE ERROR:', error);
    }
  };

  // =========================================
  // MOVE RIDER ON ROUTE
  // =========================================

  const moveRiderOnRoute = async (coordinates: any[]) => {
    let currentIndex = 0;

    // CLEAR OLD INTERVAL
    if (riderIntervalRef.current) {
      clearInterval(riderIntervalRef.current);
    }

    riderIntervalRef.current = setInterval(async () => {
      // DELIVERY COMPLETE
      if (currentIndex >= coordinates.length) {
        clearInterval(riderIntervalRef.current);

        setDeliveryStatus('Order Delivered Successfully');
        setRouteCoordinates([]);
        setDistance(0);

        setDuration(0);
        // CELEBRATION ALERT
        Alert.alert(
          '🎉 Order Delivered',
          'Your order has been delivered successfully!',
          [
            {
              text: 'Awesome 😍',
            },
          ],
        );

        //         // OPTIONAL REMOVE RIDER
        // setTimeout(() => {

        //   setRiderLocation(0 as any);

        // }, 5000);

        return;
      }

      // CURRENT POINT
      const currentPoint = coordinates[currentIndex];

      if (!currentPoint) {
        return;
      }

      const lng = currentPoint[0];

      const lat = currentPoint[1];

      // UPDATE RIDER LOCATION
      setRiderLocation({
        latitude: lat,
        longitude: lng,
      });

      // REMAINING ROUTE
      const remainingRoute = coordinates.slice(currentIndex);

      // UPDATE POLYLINE
      setRouteCoordinates(remainingRoute);

      // =====================================
      // UPDATE LIVE DISTANCE & DURATION
      // =====================================

      if (userLocation) {
        try {
          const url =
            `https://router.project-osrm.org/route/v1/driving/` +
            `${lng},${lat};` +
            `${userLocation.longitude},${userLocation.latitude}` +
            `?overview=false`;

          const response = await axios.get(url);

          const route = response?.data?.routes?.[0];

          if (route) {
            // LIVE DISTANCE
            setDistance(route.distance / 1000);

            // LIVE DURATION
            setDuration(route.duration / 60);
          }
        } catch (error) {
          console.log('DISTANCE UPDATE ERROR:', error);
        }
      }

      // CAMERA FOLLOW
      cameraRef.current?.setCamera({
        centerCoordinate: [lng, lat],
        zoomLevel: 15,
        animationDuration: 2500,
      });

      // NEXT POINT
      currentIndex = currentIndex + 1;
    }, 200); // 8 miliseconds
  };

  //   // =========================================
  //   // MOVE RIDER ON ROUTE
  //   // =========================================

  //   const moveRiderOnRoute = (
  //     coordinates: any[],
  //   ) => {

  //     let currentIndex = 0;

  //     // CLEAR OLD INTERVAL
  //     if (riderIntervalRef.current) {
  //       clearInterval(riderIntervalRef.current);
  //     }

  //     riderIntervalRef.current = setInterval(() => {

  //       // DELIVERY COMPLETE
  //       if (
  //         currentIndex >= coordinates.length
  //       ) {

  //         clearInterval(
  //           riderIntervalRef.current,
  //         );

  //         setDeliveryStatus(
  //           'Order Delivered',
  //         );

  //         return;
  //       }

  //       // CURRENT POINT
  //       const currentPoint =
  //         coordinates[currentIndex];

  //       if (!currentPoint) {
  //         return;
  //       }

  //       const lng = currentPoint[0];

  //       const lat = currentPoint[1];

  //       // UPDATE RIDER LOCATION
  //       setRiderLocation({
  //         latitude: lat,
  //         longitude: lng,
  //       });

  //       // KEEP ROUTE VISIBLE
  //       setRouteCoordinates(coordinates);

  //       // CAMERA FOLLOW
  //       cameraRef.current?.setCamera({
  //         centerCoordinate: [lng, lat],
  //         zoomLevel: 15,
  //         animationDuration: 2500,
  //       });

  //       // NEXT POINT
  //       currentIndex = currentIndex + 1;

  //     }, 3000);
  //   };

  return (
    <View style={styles.container}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="dark-content"
      />

      {/* MAP */}
      <MapLibreGL.MapView
        style={styles.map}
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
          zoomLevel={13}
          animationMode="flyTo"
          animationDuration={2000}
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
                lineWidth: 5,
                lineOpacity: 1,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
          </MapLibreGL.ShapeSource>
        )}
        {/* USER LOCATION */}
        {userLocation && (
          <MapLibreGL.PointAnnotation
            id="userLocation"
            coordinate={[userLocation.longitude, userLocation.latitude]}
          >
            <View style={styles.userMarkerOuter}>
              <View style={styles.userMarkerInner} />
            </View>
          </MapLibreGL.PointAnnotation>
        )}
        {/* RIDER */}
        {/* {riderLocation && (
          <MapLibreGL.PointAnnotation
            id="rider"
            coordinate={[riderLocation.longitude, riderLocation.latitude]}
          >
            <View style={styles.bikeContainer}>
              <Image
                source={require('../assets/images/bike.png')}
                style={styles.bike}
              />
            </View>
          </MapLibreGL.PointAnnotation>
        )} */}
        /* RIDER */
        {riderLocation && (
          <MapLibreGL.MarkerView
            id="riderMarker"
            coordinate={[riderLocation.longitude, riderLocation.latitude + 0.00030]}
          >
            <View
              style={{
                width: 60,
                height: 60,
                marginBottom: 30,
                
              }}
            >
              <Image
                source={require('../assets/images/man.png')}
                style={{
                  width: 42,
                  height: 50,
                  resizeMode: 'contain',
                  marginTop: -15,
                  transform: [{ translateY: -15 }],
                  position: 'absolute',
                  bottom: 30,
                }}
              />
            </View>
          </MapLibreGL.MarkerView>
        )}
      </MapLibreGL.MapView>

      {/* CARD */}
      <View style={styles.card}>
        <Text style={styles.title}>Live Delivery Tracking</Text>

        <Text style={styles.status}>{deliveryStatus}</Text>

        <Text style={styles.text}>Distance: {distance.toFixed(2)} KM</Text>

        <Text style={styles.text}>Duration: {duration.toFixed(0)} Min</Text>

        <Text style={styles.text}>Rider Latitude:</Text>

        <Text style={styles.value}>{riderLocation.latitude}</Text>

        <Text style={styles.text}>Rider Longitude:</Text>

        <Text style={styles.value}>{riderLocation.longitude}</Text>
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

  bikeContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },

  bike: {
    width: 60,
    height: 60,
    resizeMode: 'contain',
  },

  userMarkerOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },

  userMarkerInner: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#007AFF',
  },

  card: {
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
    marginBottom: 12,
  },

  status: {
    fontSize: 16,
    fontWeight: '700',
    color: '#007AFF',
    marginBottom: 10,
  },

  text: {
    fontSize: 15,
    color: '#333',
    marginTop: 5,
  },

  value: {
    fontSize: 14,
    color: '#007AFF',
    marginBottom: 5,
  },
});

// // MapScreen.tsx

// import React, {useEffect, useRef, useState} from 'react';

// import {
//   View,
//   Text,
//   StyleSheet,
//   PermissionsAndroid,
//   Platform,
//   Image,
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

//   const riderIntervalRef = useRef<any>(null);

//   // =========================================
//   // USER LOCATION
//   // =========================================

//   const [userLocation, setUserLocation] =
//     useState<LocationType | null>(null);

//   // =========================================
//   // RIDER START LOCATION
//   // HOWRAH STATION
//   // =========================================

//   const [riderLocation, setRiderLocation] =
//     useState<LocationType>({
//       latitude: 22.5836,
//       longitude: 88.3426,
//     });

//   // =========================================
//   // ROUTE
//   // =========================================

//   const [routeCoordinates, setRouteCoordinates] =
//     useState<any[]>([]);

//   const [distance, setDistance] = useState(0);

//   const [duration, setDuration] = useState(0);

//   const [deliveryStatus, setDeliveryStatus] =
//     useState('Rider Started From Howrah Station');

//   // =========================================
//   // INITIAL LOAD
//   // =========================================

//   useEffect(() => {
//     requestLocationPermission();

//     return () => {
//       if (riderIntervalRef.current) {
//         clearInterval(riderIntervalRef.current);
//       }
//     };
//   }, []);

//   // =========================================
//   // START DELIVERY
//   // =========================================

//   useEffect(() => {
//     if (userLocation) {
//       createRouteAndStartRide();
//     }
//   }, [userLocation]);

//   // =========================================
//   // LOCATION PERMISSION
//   // =========================================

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
//       console.log(error);
//     }
//   };

//   // =========================================
//   // USER CURRENT LOCATION
//   // =========================================

//   const getCurrentLocation = () => {
//     Geolocation.getCurrentPosition(
//       position => {
//         const lat = position.coords.latitude;

//         const lng = position.coords.longitude;

//         const current = {
//           latitude: lat,
//           longitude: lng,
//         };

//         setUserLocation(current);

//         // CAMERA MOVE
//         cameraRef.current?.setCamera({
//           centerCoordinate: [lng, lat],
//           zoomLevel: 12,
//           animationDuration: 2000,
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

//   // =========================================
//   // CREATE ROUTE
//   // =========================================

//   const createRouteAndStartRide = async () => {
//     try {
//       if (!userLocation) {
//         return;
//       }

//       const response = await axios.get(
//         `https://router.project-osrm.org/route/v1/driving/
//         ${riderLocation.longitude},
//         ${riderLocation.latitude};
//         ${userLocation.longitude},
//         ${userLocation.latitude}
//         ?overview=full&geometries=geojson`,
//       );

//       const route = response.data.routes[0];

//       const coordinates =
//         route.geometry.coordinates;

//       setRouteCoordinates(coordinates);

//       setDistance(route.distance / 1000);

//       setDuration(route.duration / 60);

//       startMovingRider(coordinates);
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   // =========================================
//   // RIDER MOVE ON POLYLINE
//   // =========================================

//   const startMovingRider = (
//     coordinates: any[],
//   ) => {
//     let index = 0;

//     if (riderIntervalRef.current) {
//       clearInterval(riderIntervalRef.current);
//     }

//     riderIntervalRef.current = setInterval(() => {
//       // DELIVERY COMPLETE
//       if (index >= coordinates.length) {
//         clearInterval(riderIntervalRef.current);

//         setDeliveryStatus('Order Delivered');

//         return;
//       }

//       const point = coordinates[index];

//       const lng = point[0];

//       const lat = point[1];

//       // UPDATE RIDER LOCATION
//       setRiderLocation({
//         latitude: lat,
//         longitude: lng,
//       });

//       // REMAINING ROUTE
//       const remainingRoute =
//         coordinates.slice(index);

//       setRouteCoordinates(remainingRoute);

//       // CAMERA FOLLOW RIDER
//       cameraRef.current?.flyTo(
//         [lng, lat],
//         2000,
//       );

//       // MOVE SPEED
//       index = index + 8;

//       // LAST POINT
//       if (index >= coordinates.length - 1) {
//         setDeliveryStatus(
//           'Rider Reached Destination',
//         );
//       }
//     }, 3000);
//   };

//   return (
//     <View style={styles.container}>
//       <StatusBar
//         translucent
//         backgroundColor="transparent"
//         barStyle="dark-content"
//       />

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         logoEnabled={false}
//         compassEnabled={true}
//         rotateEnabled={true}
//         scrollEnabled={true}
//         zoomEnabled={true}
//         pitchEnabled={true}
//         mapStyle={
//           'https://tiles.openfreemap.org/styles/liberty'
//         }>
//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={12}
//           animationMode="flyTo"
//           animationDuration={2000}
//         />

//         {/* ROUTE */}
//         {routeCoordinates.length > 0 && (
//           <MapLibreGL.ShapeSource
//             id="routeSource"
//             shape={{
//               type: 'Feature',
//               properties: {},
//               geometry: {
//                 type: 'LineString',
//                 coordinates: routeCoordinates,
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

//         {/* USER CURRENT LOCATION */}
//         {userLocation && (
//           <MapLibreGL.PointAnnotation
//             id="userLocation"
//             coordinate={[
//               userLocation.longitude,
//               userLocation.latitude,
//             ]}>
//             <View style={styles.userMarkerOuter}>
//               <View style={styles.userMarkerInner} />
//             </View>
//           </MapLibreGL.PointAnnotation>
//         )}

//         {/* RIDER */}
//         {riderLocation && (
//           <MapLibreGL.MarkerView
//             id="riderMarker"
//             coordinate={[
//               riderLocation.longitude,
//               riderLocation.latitude,
//             ]}>
//             <View style={styles.bikeContainer}>
//               <Image
//                 source={require('../assets/images/bike.gif')}
//                 style={styles.bike}
//               />
//             </View>
//           </MapLibreGL.MarkerView>
//         )}
//       </MapLibreGL.MapView>

//       {/* DELIVERY CARD */}
//       <View style={styles.card}>
//         <Text style={styles.title}>
//           Live Delivery Tracking
//         </Text>

//         <Text style={styles.status}>
//           {deliveryStatus}
//         </Text>

//         <Text style={styles.text}>
//           Distance Left:
//           {' '}
//           {distance.toFixed(2)}
//           {' '}
//           KM
//         </Text>

//         <Text style={styles.text}>
//           Estimated Time:
//           {' '}
//           {duration.toFixed(0)}
//           {' '}
//           Min
//         </Text>

//         <Text style={styles.text}>
//           Rider Latitude:
//         </Text>

//         <Text style={styles.value}>
//           {riderLocation.latitude}
//         </Text>

//         <Text style={styles.text}>
//           Rider Longitude:
//         </Text>

//         <Text style={styles.value}>
//           {riderLocation.longitude}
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

//   bikeContainer: {
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   bike: {
//     width: 60,
//     height: 60,
//     resizeMode: 'contain',
//   },

//   userMarkerOuter: {
//     width: 24,
//     height: 24,
//     borderRadius: 12,
//     backgroundColor: '#fff',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   userMarkerInner: {
//     width: 16,
//     height: 16,
//     borderRadius: 8,
//     backgroundColor: '#007AFF',
//   },

//   card: {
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
//     marginBottom: 12,
//   },

//   status: {
//     fontSize: 16,
//     fontWeight: '600',
//     color: '#007AFF',
//     marginBottom: 10,
//   },

//   text: {
//     fontSize: 15,
//     color: '#333',
//     marginTop: 5,
//   },

//   value: {
//     fontSize: 14,
//     color: '#007AFF',
//     marginBottom: 5,
//   },
// });

// // MapScreen.tsx

// import React, {
//   useEffect,
//   useRef,
//   useState,
// } from 'react';

// import {
//   View,
//   Text,
//   StyleSheet,
//   PermissionsAndroid,
//   Platform,
//   Image,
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

// export default function LiveTracking() {
//   // =========================================
//   // REFS
//   // =========================================

//  const cameraRef = useRef<any>(null);

//   const intervalRef = useRef<any>(null);

//   const isMounted = useRef(true);

//   // =========================================
//   // USER LOCATION
//   // =========================================

//   const [userLocation, setUserLocation] =
//     useState<LocationType | null>(null);

//   // =========================================
//   // RIDER LOCATION
//   // =========================================

//   const [riderLocation, setRiderLocation] =
//     useState<LocationType>({
//       latitude: 22.5836,
//       longitude: 88.3426,
//     });

//   // =========================================
//   // ROUTE
//   // =========================================

//   const [routeCoordinates, setRouteCoordinates] =
//     useState<any[]>([]);

//   const [distance, setDistance] =
//     useState(0);

//   const [duration, setDuration] =
//     useState(0);

//   const [deliveryStatus, setDeliveryStatus] =
//     useState('Rider Coming');

//   // =========================================
//   // INITIAL
//   // =========================================

//   useEffect(() => {
//     requestLocationPermission();

//     return () => {
//       isMounted.current = false;

//       if (intervalRef.current) {
//         clearInterval(intervalRef.current);
//       }
//     };
//   }, []);

//   // =========================================
//   // START RIDER MOVEMENT
//   // =========================================

//   useEffect(() => {
//     if (userLocation) {
//       startRiderMovement();
//     }
//   }, [userLocation]);

//   // =========================================
//   // LOCATION PERMISSION
//   // =========================================

//   const requestLocationPermission =
//     async () => {
//       try {
//         if (Platform.OS === 'android') {
//           const granted =
//             await PermissionsAndroid.request(
//               PermissionsAndroid.PERMISSIONS
//                 .ACCESS_FINE_LOCATION,
//             );

//           if (
//             granted ===
//             PermissionsAndroid.RESULTS.GRANTED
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

//   // =========================================
//   // GET CURRENT LOCATION
//   // =========================================

//   const getCurrentLocation = () => {
//     Geolocation.getCurrentPosition(
//       position => {
//         if (!isMounted.current) {
//           return;
//         }

//         const lat =
//           position.coords.latitude;

//         const lng =
//           position.coords.longitude;

//         const current = {
//           latitude: lat,
//           longitude: lng,
//         };

//         setUserLocation(current);

//         // CAMERA MOVE
//         if (cameraRef.current) {
//           cameraRef.current.setCamera({
//             centerCoordinate: [lng, lat],
//             zoomLevel: 14,
//             animationDuration: 2000,
//           });
//         }

//         // INITIAL ROUTE
//         getRoute(
//           riderLocation.longitude,
//           riderLocation.latitude,
//           lng,
//           lat,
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

//   // =========================================
//   // GET ROUTE
//   // =========================================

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

//       if (!route) {
//         return;
//       }

//       const coordinates =
//         route.geometry.coordinates;

//       setRouteCoordinates(coordinates);

//       setDistance(route.distance / 1000);

//       setDuration(route.duration / 60);
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   // =========================================
//   // RIDER MOVEMENT
//   // =========================================

//   const startRiderMovement = () => {
//     // CLEAR OLD INTERVAL
//     if (intervalRef.current) {
//       clearInterval(intervalRef.current);
//     }

//     intervalRef.current = setInterval(
//       async () => {
//         if (
//           !userLocation ||
//           !cameraRef.current ||
//           !isMounted.current
//         ) {
//           return;
//         }

//         setRiderLocation(prev => {
//           const riderLat =
//             prev.latitude;

//           const riderLng =
//             prev.longitude;

//           const userLat =
//             userLocation.latitude;

//           const userLng =
//             userLocation.longitude;

//           // MOVE SMALL STEP
//           const newLat =
//             riderLat +
//             (userLat - riderLat) * 0.03;

//           const newLng =
//             riderLng +
//             (userLng - riderLng) * 0.03;

//           // UPDATE ROUTE
//           getRoute(
//             newLng,
//             newLat,
//             userLng,
//             userLat,
//           );

//           // CAMERA FOLLOW
//           if (cameraRef.current) {
//             cameraRef.current.flyTo(
//               [newLng, newLat],
//               2000,
//             );
//           }

//           // DELIVERY COMPLETE
//           const distanceCheck =
//             Math.abs(userLat - newLat) +
//             Math.abs(userLng - newLng);

//           if (distanceCheck < 0.001) {
//             clearInterval(
//               intervalRef.current,
//             );

//             setDeliveryStatus(
//               'Order Delivered',
//             );
//           }

//           return {
//             latitude: newLat,
//             longitude: newLng,
//           };
//         });
//       },
//       3000,
//     );
//   };

//   return (
//     <View style={styles.container}>
//       <StatusBar
//         translucent
//         backgroundColor="transparent"
//         barStyle="dark-content"
//       />

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         logoEnabled={false}
//         compassEnabled={true}
//         rotateEnabled={true}
//         scrollEnabled={true}
//         zoomEnabled={true}
//         pitchEnabled={true}
//         mapStyle="https://tiles.openfreemap.org/styles/liberty">
//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={14}
//         />

//         {/* ROUTE */}
//         {routeCoordinates.length > 0 && (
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
//                 lineCap: 'round',
//                 lineJoin: 'round',
//               }}
//             />
//           </MapLibreGL.ShapeSource>
//         )}

//         {/* USER LOCATION */}
//         {userLocation && (
//           <MapLibreGL.PointAnnotation
//             id="userLocation"
//             coordinate={[
//               userLocation.longitude,
//               userLocation.latitude,
//             ]}>
//             <View
//               style={
//                 styles.userMarker
//               }>
//               <View
//                 style={styles.userDot}
//               />
//             </View>
//           </MapLibreGL.PointAnnotation>
//         )}

//         {/* RIDER */}
//         <MapLibreGL.MarkerView
//           id="riderMarker"
//           coordinate={[
//             riderLocation.longitude,
//             riderLocation.latitude,
//           ]}>
//           <Image
//             source={require('../assets/images/bike.png')}
//             style={styles.bike}
//           />
//         </MapLibreGL.MarkerView>
//       </MapLibreGL.MapView>

//       {/* CARD */}
//       <View style={styles.card}>
//         <Text style={styles.title}>
//           Live Delivery Tracking
//         </Text>

//         <Text style={styles.text}>
//           Status: {deliveryStatus}
//         </Text>

//         <Text style={styles.text}>
//           Distance:{' '}
//           {distance.toFixed(2)} KM
//         </Text>

//         <Text style={styles.text}>
//           Time:{' '}
//           {duration.toFixed(0)} Min
//         </Text>

//         <Text style={styles.text}>
//           Rider Latitude:
//         </Text>

//         <Text style={styles.value}>
//           {riderLocation.latitude}
//         </Text>

//         <Text style={styles.text}>
//           Rider Longitude:
//         </Text>

//         <Text style={styles.value}>
//           {riderLocation.longitude}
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

//   bike: {
//     width: 60,
//     height: 60,
//     resizeMode: 'contain',
//   },

//   userMarker: {
//     width: 24,
//     height: 24,
//     borderRadius: 12,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: '#fff',
//   },

//   userDot: {
//     width: 16,
//     height: 16,
//     borderRadius: 8,
//     backgroundColor: '#007AFF',
//   },

//   card: {
//     position: 'absolute',
//     bottom: 20,
//     left: 15,
//     right: 15,
//     backgroundColor: '#fff',
//     borderRadius: 20,
//     padding: 20,
//     elevation: 10,
//   },

//   title: {
//     fontSize: 20,
//     fontWeight: '700',
//     color: '#000',
//     marginBottom: 15,
//   },

//   text: {
//     fontSize: 15,
//     color: '#333',
//     marginTop: 5,
//   },

//   value: {
//     fontSize: 14,
//     color: '#007AFF',
//     marginBottom: 5,
//   },
// });

// // MapScreen.tsx

// import React, {useEffect, useRef, useState} from 'react';

// import {
//   View,
//   Text,
//   StyleSheet,
//   PermissionsAndroid,
//   Platform,
//   Image,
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

// export default function LiveTracking() {
//   const cameraRef = useRef<any>(null);

//   // =========================================
//   // USER LIVE LOCATION
//   // =========================================

//   const [userLocation, setUserLocation] =
//     useState<LocationType | null>(null);

//   // =========================================
//   // RIDER LOCATION
//   // START = HOWRAH STATION
//   // =========================================

//   const [riderLocation, setRiderLocation] =
//     useState<LocationType>({
//       latitude: 22.5836,
//       longitude: 88.3426,
//     });

//   // =========================================
//   // ROUTE
//   // =========================================

//   const [routeCoordinates, setRouteCoordinates] = useState<any[]>([]);

//   const [distance, setDistance] = useState(0);

//   const [duration, setDuration] = useState(0);

//   const [deliveryStatus, setDeliveryStatus] =
//     useState('Rider Coming');

//   // =========================================
//   // GET USER LOCATION
//   // =========================================

//   useEffect(() => {
//     requestLocationPermission();
//   }, []);

//   // =========================================
//   // START RIDER MOVEMENT
//   // =========================================

//   useEffect(() => {
//     if (userLocation) {
//       startRiderMovement();
//     }
//   }, [userLocation]);

//   // =========================================
//   // LOCATION PERMISSION
//   // =========================================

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

//   // =========================================
//   // GET CURRENT LOCATION
//   // =========================================

//   const getCurrentLocation = () => {
//     Geolocation.getCurrentPosition(
//       position => {
//         const lat = position.coords.latitude;

//         const lng = position.coords.longitude;

//         const current = {
//           latitude: lat,
//           longitude: lng,
//         };

//         setUserLocation(current);

//         // CAMERA
//         cameraRef.current?.setCamera({
//           centerCoordinate: [lng, lat],
//           zoomLevel: 13,
//           animationDuration: 2000,
//         });

//         // INITIAL ROUTE
//         getRoute(
//           riderLocation.longitude,
//           riderLocation.latitude,
//           lng,
//           lat,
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

//   // =========================================
//   // GET ROUTE
//   // =========================================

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

//       const route = response.data.routes[0];

//       const coordinates = route.geometry.coordinates;

//       setRouteCoordinates(coordinates);

//       setDistance(route.distance / 1000);

//       setDuration(route.duration / 60);
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   // =========================================
//   // RIDER LIVE MOVEMENT
//   // =========================================

//   const startRiderMovement = () => {
//     const interval = setInterval(async () => {
//       if (!userLocation) {
//         return;
//       }

//       const riderLat = riderLocation.latitude;

//       const riderLng = riderLocation.longitude;

//       const userLat = userLocation.latitude;

//       const userLng = userLocation.longitude;

//       // MOVE RIDER LITTLE STEP
//       const newLat =
//         riderLat + (userLat - riderLat) * 0.03;

//       const newLng =
//         riderLng + (userLng - riderLng) * 0.03;

//       const updatedRider = {
//         latitude: newLat,
//         longitude: newLng,
//       };

//       // UPDATE RIDER LOCATION
//       setRiderLocation(updatedRider);

//       // UPDATE ROUTE
//       getRoute(
//         newLng,
//         newLat,
//         userLng,
//         userLat,
//       );

//       // CAMERA FOLLOW RIDER
//       cameraRef.current?.flyTo(
//         [newLng, newLat],
//         2000,
//       );

//       // CHECK DELIVERY COMPLETE
//       const distanceCheck =
//         Math.abs(userLat - newLat) +
//         Math.abs(userLng - newLng);

//       if (distanceCheck < 0.001) {
//         clearInterval(interval);

//         setDeliveryStatus('Order Delivered');
//       }
//     }, 3000);
//   };

//   return (
//     <View style={styles.container}>
//       <StatusBar
//         translucent
//         backgroundColor="transparent"
//         barStyle="dark-content"
//       />

//       {/* MAP */}
//       <MapLibreGL.MapView
//         style={styles.map}
//         logoEnabled={false}
//         compassEnabled={true}
//         rotateEnabled={true}
//         scrollEnabled={true}
//         zoomEnabled={true}
//         pitchEnabled={true}
//         mapStyle={
//           'https://tiles.openfreemap.org/styles/liberty'
//         }>
//         {/* CAMERA */}
//         <MapLibreGL.Camera
//           ref={cameraRef}
//           zoomLevel={13}
//         />

//         {/* ROUTE */}
//         {routeCoordinates.length > 0 && (
//           <MapLibreGL.ShapeSource
//             id="routeSource"
//             shape={{
//               type: 'Feature',
//               properties: {},
//               geometry: {
//                 type: 'LineString',
//                 coordinates: routeCoordinates,
//               },
//             }}>
//             <MapLibreGL.LineLayer
//               id="routeLayer"
//               style={{
//                 lineColor: '#007AFF',
//                 lineWidth: 6,
//                 lineCap: 'round',
//                 lineJoin: 'round',
//               }}
//             />
//           </MapLibreGL.ShapeSource>
//         )}

//         {/* USER LOCATION */}
//         {userLocation && (
//           <MapLibreGL.PointAnnotation
//             id="userLocation"
//             coordinate={[
//               userLocation.longitude,
//               userLocation.latitude,
//             ]}>
//             <View style={styles.userMarker}>
//               <View style={styles.userDot} />
//             </View>
//           </MapLibreGL.PointAnnotation>
//         )}

//         {/* RIDER */}
//         {riderLocation && (
//           <MapLibreGL.MarkerView
//             id="riderMarker"
//             coordinate={[
//               riderLocation.longitude,
//               riderLocation.latitude,
//             ]}>
//             <Image
//               source={require('../assets/images/bike.gif')}
//               style={styles.bike}
//             />
//           </MapLibreGL.MarkerView>
//         )}
//       </MapLibreGL.MapView>

//       {/* INFO CARD */}
//       <View style={styles.card}>
//         <Text style={styles.title}>
//           Live Delivery Tracking
//         </Text>

//         <Text style={styles.text}>
//           Status: {deliveryStatus}
//         </Text>

//         <Text style={styles.text}>
//           Distance: {distance.toFixed(2)} KM
//         </Text>

//         <Text style={styles.text}>
//           Time: {duration.toFixed(0)} Min
//         </Text>

//         <Text style={styles.text}>
//           Rider Latitude:
//         </Text>

//         <Text style={styles.value}>
//           {riderLocation.latitude}
//         </Text>

//         <Text style={styles.text}>
//           Rider Longitude:
//         </Text>

//         <Text style={styles.value}>
//           {riderLocation.longitude}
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

//   bike: {
//     width: 60,
//     height: 60,
//     resizeMode: 'contain',
//   },

//   userMarker: {
//     width: 24,
//     height: 24,
//     borderRadius: 12,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: '#fff',
//   },

//   userDot: {
//     width: 16,
//     height: 16,
//     borderRadius: 8,
//     backgroundColor: '#007AFF',
//   },

//   card: {
//     position: 'absolute',
//     bottom: 20,
//     left: 15,
//     right: 15,
//     backgroundColor: '#fff',
//     borderRadius: 20,
//     padding: 20,
//     elevation: 10,
//   },

//   title: {
//     fontSize: 20,
//     fontWeight: '700',
//     color: '#000',
//     marginBottom: 15,
//   },

//   text: {
//     fontSize: 15,
//     color: '#333',
//     marginTop: 5,
//   },

//   value: {
//     fontSize: 14,
//     color: '#007AFF',
//     marginBottom: 5,
//   },
// });
