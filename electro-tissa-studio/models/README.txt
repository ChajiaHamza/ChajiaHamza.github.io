ELECTRO TISSA - models/
=======================

The cut-out model is NOT in this zip (a 4.4 MB weight file). Download it once,
put it here with this exact name, and commit it with the rest of the folder:

  models/u2netp.onnx
    4,574,861 bytes
    sha256 309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8
    https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx

The other three files are the onnxruntime-web 1.22.0 runtime, already included:

  models/ort.wasm.bundle.min.mjs        48,273 bytes
    sha256 e53392ea5f0e654acf1866c16564b340661ed5d238f692c3c2bd40b940f924a2
  models/ort-wasm-simd-threaded.mjs     20,856 bytes
    sha256 30dd851d9c00622940500f71ddd2ff8820c5cb65270816080175b958705385a8
  models/ort-wasm-simd-threaded.wasm 11,210,254 bytes
    sha256 71aef04959c5c1b6de461b6538e2058e306610034a85aad2742d0c7fd4533fe4
    all three from https://registry.npmjs.org/onnxruntime-web/-/onnxruntime-web-1.22.0.tgz

Licences: u2netp is U-2-Net, Xuebin Qin et al., Apache-2.0
(https://github.com/xuebinqin/U-2-Net). onnxruntime-web is MIT (Microsoft).

First load for the studio: 15,854,244 bytes of model payload (u2netp 4,574,861
+ wasm 11,210,254 + two loaders 69,129). The service worker keeps them cache-first.
