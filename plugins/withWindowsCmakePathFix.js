const { withProjectBuildGradle } = require("expo/config-plugins");

const MARKER = "// withWindowsCmakePathFix";
const SNIPPET = `${MARKER}
if (System.getProperty("os.name").toLowerCase(java.util.Locale.ROOT).contains("windows")) {
  def cxxRoot = new File(System.getProperty("user.home"), ".cxx")
  subprojects { sub ->
    def configureCmake = { ext, boolean always ->
      if (always || ext.externalNativeBuild.cmake.path != null) {
        def shortId = Integer.toHexString(sub.path.hashCode())
        ext.externalNativeBuild.cmake.buildStagingDirectory = new File(cxxRoot, shortId)
        ext.defaultConfig.externalNativeBuild.cmake.arguments("-DCMAKE_OBJECT_PATH_MAX=250")
      }
    }
    sub.plugins.withId("com.android.library") {
      sub.extensions.findByName("androidComponents")?.finalizeDsl { ext -> configureCmake(ext, false) }
    }
    sub.plugins.withId("com.android.application") {
      sub.extensions.findByName("androidComponents")?.finalizeDsl { ext -> configureCmake(ext, true) }
    }
  }
}
`;

/**
 * Keeps Android CMake staging paths and object file paths below Windows' 260-char MAX_PATH limit
 * (no-op on macOS/Linux/EAS cloud builders).
 */
module.exports = function withWindowsCmakePathFix(config) {
  return withProjectBuildGradle(config, (mod) => {
    if (mod.modResults.language !== "groovy" || mod.modResults.contents.includes(MARKER)) {
      return mod;
    }
    const anchor = 'apply plugin: "expo-root-project"';
    if (mod.modResults.contents.includes(anchor)) {
      mod.modResults.contents = mod.modResults.contents.replace(anchor, `${SNIPPET}\n${anchor}`);
    }
    return mod;
  });
};
