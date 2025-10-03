import React, {useEffect, useRef} from 'react';
import {View, Animated, Easing, StyleSheet} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

const LoadingAnimation = ({size = 80, colors = ['#B94EA0', '#764ba2']}) => {
  const spinValue = useRef(new Animated.Value(0)).current;
  const scaleValue = useRef(new Animated.Value(0.8)).current;
  const pulseValue = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Spinning animation
    const spinAnimation = Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 2000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    // Scale animation
    const scaleAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(scaleValue, {
          toValue: 1.2,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scaleValue, {
          toValue: 0.8,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    // Pulse animation for outer ring
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseValue, {
          toValue: 1.3,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseValue, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    // Start all animations
    spinAnimation.start();
    scaleAnimation.start();
    pulseAnimation.start();

    // Cleanup function
    return () => {
      spinAnimation.stop();
      scaleAnimation.stop();
      pulseAnimation.stop();
    };
  }, []);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={[styles.container, {width: size * 1.5, height: size * 1.5}]}>
      {/* Outer pulsing ring */}
      <Animated.View
        style={[
          styles.outerRing,
          {
            width: size * 1.2,
            height: size * 1.2,
            borderRadius: (size * 1.2) / 2,
            transform: [{scale: pulseValue}],
          },
        ]}>
        <LinearGradient
          colors={[...colors, colors[0]]}
          style={[
            styles.outerGradient,
            {
              width: size * 1.2,
              height: size * 1.2,
              borderRadius: (size * 1.2) / 2,
            },
          ]}
        />
      </Animated.View>

      {/* Main spinning circle */}
      <Animated.View
        style={[
          styles.spinner,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            transform: [{rotate: spin}, {scale: scaleValue}],
          },
        ]}>
        <LinearGradient
          colors={colors}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={[
            styles.spinnerGradient,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
            },
          ]}>
          <View
            style={[
              styles.innerCircle,
              {
                width: size * 0.4,
                height: size * 0.4,
                borderRadius: (size * 0.4) / 2,
              },
            ]}
          />
        </LinearGradient>
      </Animated.View>

      {/* Center dot */}
      <View
        style={[
          styles.centerDot,
          {
            width: size * 0.15,
            height: size * 0.15,
            borderRadius: (size * 0.15) / 2,
          },
        ]}>
        <LinearGradient
          colors={colors.slice().reverse()}
          style={[
            styles.dotGradient,
            {
              width: size * 0.15,
              height: size * 0.15,
              borderRadius: (size * 0.15) / 2,
            },
          ]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  outerRing: {
    position: 'absolute',
    opacity: 0.3,
  },
  outerGradient: {
    borderWidth: 2,
    borderColor: 'transparent',
  },
  spinner: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  spinnerGradient: {
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  innerCircle: {
    backgroundColor: '#fff',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  centerDot: {
    position: 'absolute',
    elevation: 10,
  },
  dotGradient: {
    elevation: 10,
  },
});

export default LoadingAnimation;