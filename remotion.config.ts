import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(false); // Protect existing v1/v2/v3 renders
Config.setCodec('h264');
Config.setPixelFormat('yuv420p');
Config.setCrf(18); // High visual clarity for dark gold/indigo gradients before IG/YT re-encoding
Config.setChromiumOpenGlRenderer('angle'); // Recommended for local Three.js in Remotion 4.x
