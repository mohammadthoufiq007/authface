/**
 * FaceAuthBridge.m
 *
 * Objective-C bridging header that exposes the Swift FaceAuthEngine class
 * to the React Native runtime. This file must be included in the Xcode project
 * and compiled together with FaceAuthEngine.swift.
 *
 * React Native looks for @objc(FaceAuthEngine) and RCT_EXTERN_MODULE to
 * discover and register this module automatically.
 */

#import <React/RCTBridgeModule.h>

RCT_EXTERN_MODULE(FaceAuthEngine, NSObject)

/**
 * initializeModels
 * Loads the three TFLite models from the main bundle.
 * resolve: @YES on success, reject on failure.
 */
RCT_EXTERN_METHOD(
  initializeModels:(RCTPromiseResolveBlock)resolve
  reject:(RCTPromiseRejectBlock)reject
)

/**
 * processFrame
 * Runs face detection → liveness check → embedding extraction on a local image URI.
 *
 * @param imagePath  Local file:// URI from react-native-camera.
 * resolve: NSDictionary { embedding: [NSNumber] } or nil if liveness fails.
 */
RCT_EXTERN_METHOD(
  processFrame:(NSString *)imagePath
  resolve:(RCTPromiseResolveBlock)resolve
  reject:(RCTPromiseRejectBlock)reject
)
