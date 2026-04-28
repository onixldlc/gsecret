/**
 * Minimal protobuf wire-format reader.
 * Only supports the subset needed for Google Authenticator's migration format:
 *  - varints (wire type 0)
 *  - length-delimited fields (wire type 2)
 */

function readVarint(buf, pos) {
  let result = 0, shift = 0;
  while (pos < buf.length) {
    const b = buf[pos++];
    result |= (b & 0x7F) << shift;
    shift += 7;
    if (!(b & 0x80)) break;
  }
  return { value: result, pos };
}

/**
 * Iterate over protobuf fields in `buf`, calling `onField(fieldNumber, value, wireType)`
 * where `value` is either a Uint8Array (wire 2) or a number (wire 0).
 */
function iterateFields(buf, onField) {
  let pos = 0;
  while (pos < buf.length) {
    const tag = readVarint(buf, pos); pos = tag.pos;
    const fieldNum = tag.value >> 3;
    const wireType = tag.value & 7;

    if (wireType === 2) {
      const len = readVarint(buf, pos); pos = len.pos;
      const chunk = buf.slice(pos, pos + len.value); pos += len.value;
      onField(fieldNum, chunk, wireType);
    } else if (wireType === 0) {
      const v = readVarint(buf, pos); pos = v.pos;
      onField(fieldNum, v.value, wireType);
    } else {
      break; // unsupported wire type
    }
  }
}

window.Protobuf = { readVarint, iterateFields };