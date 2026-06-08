// import { View, Text,Alert } from 'react-native'
// import React, { useState }  from 'react'
// import GlobalAuth from '../GlobalContainer/GlobalLoginAuth';
// import GlobalApi from './GlobalApi';    
// import GlobleSocialButton from './GlobalSocialButtons';
// import firebase from '@react-native-firebase/app';
// import auth from '@react-native-firebase/auth';

// const GlobalSocialAuth = ({ navigation }: any) => {
//     const [loading, setLoading] = useState(false);

//   const handleGoogleLogin = async () => {

// setLoading(true);

//     try {
//       const response = await fetch(`${GlobalApi.baseUrl}api/auth/social-login`, {
//         method: 'POST',
//         headers: {
//           'Content-Type': 'application/json',
//         },body: JSON.stringify({
//            provider: 'firebase_google', // ✅ IDENTIFY PROVIDER
//            idToken: await auth().currentUser?.getIdToken(), // ✅ FIREBASE ID TOKEN
              
//         }),
        
//       });

//       const result = await response.json(); // ✅ VERY IMPORTANT

//       // ❌ Handle API-level failure
//       if (!response.ok || !result.success) {
//         Alert.alert('FoodyPly', result.message || 'Login failed');
//         return;
//       }

//       // ✅ STORE FULL RESPONSE GLOBALLY
//       //GlobalAuth.setAuthData(result);

//       console.log('User:', GlobalAuth.user);
//       console.log('Access Token:', GlobalAuth.accessToken);

//       // ✅ NAVIGATE AFTER SUCCESS
//       navigation.reset({
//         index: 0,
//         routes: [{ name: 'Dashboard' }],
//       });

//     } catch (error) {
//       Alert.alert('FoodyPly', 'Unable to connect to server');
//     } finally {
//       setLoading(false);
//     }

// };

//   return (
//     <View>
//       <Text>GlobalSocialAuth</Text>
//     </View>
//   )
// }

// export default GlobalSocialAuth



import React, { useEffect, useState } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  Alert,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

import auth from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

import {
  LoginManager,
  AccessToken,
  AuthenticationToken,
  // Settings,
} from 'react-native-fbsdk-next';

import GlobalStyles from '../assets/Styles/GlobalStyles';
import GlobalApi from './GlobalApi';


// Settings.setAppID('978232395164318');
// Settings.initializeSDK();

const GOOGLE_WEB_CLIENT_ID =
  '720080454964-otev4leastlqa94ucrg3kglnbgmo3tqd.apps.googleusercontent.com';

// If you use Firebase, create and add GoogleService-Info.plist to ios/Foodyply.
// Otherwise replace the iosClientId value below with your iOS OAuth client ID.
const GOOGLE_IOS_CLIENT_ID =
  '720080454964-otev4leastlqa94ucrg3kglnbgmo3tqd.apps.googleusercontent.com';

const GlobalSocialAuth = () => {
  const navigation: any = useNavigation();

  useEffect(() => {
    try {
      GoogleSignin.configure({
        webClientId: GOOGLE_WEB_CLIENT_ID,
        iosClientId: GOOGLE_IOS_CLIENT_ID,
        offlineAccess: true,
      });
    } catch (error) {
      console.warn('Google Sign-In configure failed:', error);
      if (Platform.OS === 'ios') {
        Alert.alert(
          'Google Sign-In Setup',
          'Google Sign-In requires a valid iOS client ID or GoogleService-Info.plist. Add GoogleService-Info.plist to ios/Foodyply or update GOOGLE_IOS_CLIENT_ID in src/GlobalContainer/GlobalSocialAuth.tsx.',
        );
      }
    }
  }, []);


  const [loading, setLoading] = useState(false);

  // =========================
  // COMMON API FUNCTION
  // =========================
  const handleSocialLogin = async (
    provider: string,
    userCredential: any,
  ) => {
    setLoading(true);

    try {
      // FIREBASE ID TOKEN
      const firebaseIdToken =
        await userCredential.user.getIdToken();

      console.log('PROVIDER => ', provider);
      console.log('FIREBASE TOKEN => ', firebaseIdToken);

      // API CALL
      const response = await fetch(
        `${GlobalApi.baseUrl}api/auth/social-login`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },

          body: JSON.stringify({
            provider: provider,
            idToken: firebaseIdToken,
          }),
        },
      );

      const result = await response.json();

      console.log('API RESPONSE => ', result);

      // ERROR HANDLE
      if (!response.ok || !result.success) {
        Alert.alert(
          'FoodyPly',
          result.message || 'Login failed',
        );
        return;
      }

      // SUCCESS
      Alert.alert(
        'Success',
        `${provider} Login Success`,
      );

      // NAVIGATION
      navigation.reset({
        index: 0,
        routes: [{ name: 'Dashboard' }],
      });

    } catch (error) {
      console.log('SOCIAL LOGIN ERROR => ', error);

      Alert.alert(
        'FoodyPly',
        'Unable to connect server',
      );
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // GOOGLE LOGIN
  // =========================
  const GoogleSignIn = async () => {
    try {
      // PLAY SERVICE
      await GoogleSignin.hasPlayServices();

      // SHOW ACCOUNT LIST
      await GoogleSignin.signOut();

      // GOOGLE LOGIN
      const response = await GoogleSignin.signIn();

      console.log('GOOGLE RESPONSE => ', response);

      // GOOGLE TOKEN
      const { idToken } =
        await GoogleSignin.getTokens();

      // FIREBASE CREDENTIAL
      const googleCredential =
        auth.GoogleAuthProvider.credential(idToken);

      // FIREBASE LOGIN
      const userCredential =
        await auth().signInWithCredential(
          googleCredential,
        );

      // COMMON FUNCTION
      await handleSocialLogin(
        'firebase_google',
        userCredential,
      );

    } catch (error) {
      console.log('GOOGLE LOGIN ERROR => ', error);

      Alert.alert(
        'Google Login Error',
        String(error),
      );
    }
  };
// // =========================
// // FACEBOOK LOGIN
// // =========================

// const FacebookLogin = async () => {
//   try {
//     // LOGOUT FIRST
//     LoginManager.logOut();

//     // FACEBOOK LOGIN
//     const result = await LoginManager.logInWithPermissions(
//       ['public_profile', 'email'],
//       'limited', // ios limited login
//       'my_nonce',
//     );

//     console.log('FB RESULT => ', result);

//     // CANCEL CHECK
//     if (result.isCancelled) {
//       Alert.alert(
//         'Cancelled',
//         'Facebook login cancelled',
//       );
//       return;
//     }

//     let token = null;

//     // =========================
//     // IOS LIMITED LOGIN
//     // =========================
//     if (Platform.OS === 'ios') {
//       const data =
//         await AuthenticationToken.getAuthenticationTokenIOS();

//       console.log(
//         'IOS AUTH TOKEN => ',
//         data?.authenticationToken,
//       );

//       token = data?.authenticationToken;
//     }

//     // =========================
//     // ANDROID NORMAL TOKEN
//     // =========================
//     else {
//       const data =
//         await AccessToken.getCurrentAccessToken();

//       console.log(
//         'ANDROID ACCESS TOKEN => ',
//         data?.accessToken,
//       );

//       token = data?.accessToken;
//     }

//     // TOKEN CHECK
//     if (!token) {
//       Alert.alert(
//         'Error',
//         'Facebook token not found',
//       );
//       return;
//     }

//     // FIREBASE CREDENTIAL
//     const facebookCredential =
//       auth.FacebookAuthProvider.credential(
//         token,
//       );

//     // FIREBASE LOGIN
//     const userCredential =
//       await auth().signInWithCredential(
//         facebookCredential,
//       );

//     console.log(
//       'FACEBOOK USER => ',
//       userCredential,
//     );

//     // COMMON FUNCTION
//     await handleSocialLogin(
//       'firebase_facebook',
//       userCredential,
//     );

//   } catch (error) {
//     console.log(
//       'FACEBOOK LOGIN ERROR => ',
//       error,
//     );

//     Alert.alert(
//       'Facebook Login Error',
//       String(error),
//     );
//   }
// };
  // // =========================
  // // FACEBOOK LOGIN
  // // =========================
  // const FacebookLogin = async () => {
  //   try {
  //     // LOGOUT FIRST
  //     LoginManager.logOut();

  //     // FACEBOOK LOGIN
  //    const result =
  //       await LoginManager.logInWithPermissions([
  //         'public_profile',
  //         'email',
  //       ]); 

  // //     try {
  // //   const result = await LoginManager.logInWithPermissions(
  // //     [
  // //       "public_profile",
  // //       "email",
  // //     ],
  // //     "limited",
  // //     "my_nonce", // Optional
  // //   );
  // //   console.log(result);
  // //   if (Platform.OS === "ios") {
  // //     // This token **cannot** be used to access the Graph API.
  // //     // https://developers.facebook.com/docs/facebook-login/limited-login/
  // //     const result = await AuthenticationToken.getAuthenticationTokenIOS();
  // //     console.log(result?.authenticationToken);
  // //   } else {
  // //     // This token can be used to access the Graph API.
  // //     const result = await AccessToken.getCurrentAccessToken();
  // //     console.log(result?.accessToken);
  // //   }
  // // } catch (error) {
  // //   console.log(error);
  // // }

  //     // CANCEL CHECK
  //     if (result.isCancelled) {
  //       Alert.alert(
  //         'Cancelled',
  //         'Facebook login cancelled',
  //       );
  //       return;
  //     }

  //     // ACCESS TOKEN
  //     const data =
  //       await AccessToken.getCurrentAccessToken();

  //     if (!data) {
  //       Alert.alert(
  //         'Error',
  //         'Access token not found',
  //       );
  //       return;
  //     }

  //     // FIREBASE CREDENTIAL
  //     const facebookCredential =
  //       auth.FacebookAuthProvider.credential(
  //         data.accessToken,
  //       );

  //     // FIREBASE LOGIN
  //     const userCredential =
  //       await auth().signInWithCredential(
  //         facebookCredential,
  //       );

  //     // COMMON FUNCTION
  //     await handleSocialLogin(
  //       'firebase_facebook',
  //       userCredential,
  //     );

  //   } catch (error) {
  //     console.log('FACEBOOK LOGIN ERROR => ', error);

  //     Alert.alert(
  //       'Facebook Login Error',
  //       String(error),
  //     );
  //   }
  // };


// =========================
// FACEBOOK LOGIN
// =========================

const FacebookLogin = async () => {

  try {

    // LOGOUT FIRST
    LoginManager.logOut();

    // NONCE
    const nonce = 'my_nonce';

    // =========================
    // FACEBOOK LOGIN
    // =========================

    const result =
      await LoginManager.logInWithPermissions(
        ['public_profile', 'email'],
        Platform.OS === 'ios'
          ? 'limited'
          : 'enabled',
        nonce,
      );

    console.log(
      'FB RESULT => ',
      result,
    );

    // =========================
    // CANCEL CHECK
    // =========================

    if (result.isCancelled) {

      Alert.alert(
        'Cancelled',
        'Facebook login cancelled',
      );

      return;
    }

    let facebookCredential = null;

    // =========================
    // IOS LIMITED LOGIN
    // =========================

    if (Platform.OS === 'ios') {

      const data =
        await AuthenticationToken.getAuthenticationTokenIOS();

      console.log(
        'IOS AUTH TOKEN => ',
        data?.authenticationToken,
      );

      // TOKEN CHECK
      if (!data?.authenticationToken) {

        Alert.alert(
          'Error',
          'Facebook auth token not found',
        );

        return;
      }

      // OAUTH PROVIDER
      const provider =
        new auth.OAuthProvider(
          'facebook.com',
        );

      // LIMITED LOGIN CREDENTIAL
      facebookCredential =
        provider.credential(
          data.authenticationToken,
          nonce,
        );
    }

    // =========================
    // ANDROID NORMAL LOGIN
    // =========================

    else {

      const data =
        await AccessToken.getCurrentAccessToken();

      console.log(
        'ANDROID ACCESS TOKEN => ',
        data?.accessToken,
      );

      // TOKEN CHECK
      if (!data?.accessToken) {

        Alert.alert(
          'Error',
          'Facebook access token not found',
        );

        return;
      }

      // NORMAL FACEBOOK CREDENTIAL
      facebookCredential =
        auth.FacebookAuthProvider.credential(
          data.accessToken,
        );
    }

    // =========================
    // FIREBASE LOGIN
    // =========================

    const userCredential =
      await auth().signInWithCredential(
        facebookCredential,
      );

    console.log(
      'FACEBOOK USER => ',
      userCredential,
    );

    // =========================
    // COMMON LOGIN API
    // =========================

    await handleSocialLogin(
      'firebase_facebook',
      userCredential,
    );

  } catch (error) {

    console.log(
      'FACEBOOK LOGIN ERROR => ',
      error,
    );

    Alert.alert(
      'Facebook Login Error',
      JSON.stringify(error),
    );
  }
};
  return (
    <View style={GlobalStyles.socialContainer}>
      {/* GOOGLE BUTTON */}
      <TouchableOpacity
        style={GlobalStyles.socialButton}
        onPress={GoogleSignIn}
      >
        <Image
          source={require('../assets/images/GoogleIcon.png')}
          style={GlobalStyles.socialIcon}
        />
      </TouchableOpacity>

      {/* FACEBOOK BUTTON */}
      <TouchableOpacity
        style={GlobalStyles.socialButton}
        onPress={FacebookLogin}
      >
        <Image
          source={require('../assets/images/FacebookIcon.png')}
          style={GlobalStyles.socialIcon}
        />
      </TouchableOpacity>
    </View>
  );
};

export default GlobalSocialAuth;