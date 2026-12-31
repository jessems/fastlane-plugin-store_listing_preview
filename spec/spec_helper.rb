$LOAD_PATH.unshift(File.expand_path('../lib', __dir__))

require 'json'
require 'tmpdir'
require 'zlib'
require 'fastlane'
require 'fastlane/plugin/store_listing_preview'

Fastlane.load_actions

def write(root, files)
  files.each do |name, content|
    path = File.join(root, name)
    FileUtils.mkdir_p(File.dirname(path))
    File.binwrite(path, content)
  end
end

# A valid one-colour PNG; `shade` makes two of the same size differ
def png(width, height, shade = 0)
  chunk = ->(type, data) { [data.bytesize].pack("N") + type + data + [Zlib.crc32(type + data)].pack("N") }
  "\x89PNG\r\n\x1A\n".b + chunk.call("IHDR", [width, height, 8, 0, 0, 0, 0].pack("NNC5")) +
    chunk.call("IDAT", Zlib.deflate(("\0".b + (shade.chr.b * width)) * height)) + chunk.call("IEND", "".b)
end
