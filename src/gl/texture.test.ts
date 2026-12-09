import { describe, expect, it, vi } from 'vitest'
import { FakeGl2 } from './fakegl'
import {
  TEXTURE_SCRATCH_UNIT,
  createFieldTexture,
  createLutTexture,
  createSolidTexture,
  createTexture,
  disposeTexture,
} from './texture'

const glOf = (gl: FakeGl2) => gl as unknown as WebGL2RenderingContext
const K = new FakeGl2()
const source = () => document.createElement('canvas')

describe('createTexture', () => {
  it('uploads the source on the scratch unit with straight-alpha defaults', () => {
    const gl = new FakeGl2()
    const bitmap = source()
    const texture = createTexture(glOf(gl), bitmap)
    expect(texture).toBeDefined()
    expect(gl.activeTextures).toEqual([gl.TEXTURE0 + TEXTURE_SCRATCH_UNIT])
    expect(gl.texImageCalls).toEqual([
      [gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap],
    ])
    expect(gl.pixelStores).toEqual([
      [gl.UNPACK_FLIP_Y_WEBGL, false],
      [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false],
      [gl.UNPACK_ALIGNMENT, 4],
    ])
    expect(gl.texParams).toEqual([
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
    expect(gl.mipmapRequests).toBe(0)
  })

  it.each([
    ['nearest filtering', { linear: false }, K.NEAREST, K.CLAMP_TO_EDGE],
    ['repeat wrap', { clamp: false }, K.LINEAR, K.REPEAT],
  ])('%s changes only the named parameters', (_label, options, minFilter, wrap) => {
    const gl = new FakeGl2()
    createTexture(glOf(gl), source(), options)
    const byName = new Map(gl.texParams)
    expect(byName.get(gl.TEXTURE_MIN_FILTER)).toBe(minFilter)
    expect(byName.get(gl.TEXTURE_WRAP_S)).toBe(wrap)
    expect(byName.get(gl.TEXTURE_WRAP_T)).toBe(wrap)
  })

  it('builds a mip chain when asked, with the matching min filter', () => {
    const gl = new FakeGl2()
    createTexture(glOf(gl), source(), { mipmaps: true })
    expect(gl.mipmapRequests).toBe(1)
    expect(new Map(gl.texParams).get(gl.TEXTURE_MIN_FILTER)).toBe(gl.LINEAR_MIPMAP_LINEAR)

    const nearest = new FakeGl2()
    createTexture(glOf(nearest), source(), { mipmaps: true, linear: false })
    expect(new Map(nearest.texParams).get(nearest.TEXTURE_MIN_FILTER)).toBe(
      nearest.NEAREST_MIPMAP_NEAREST,
    )
  })

  it('honours flipY in the pixel store', () => {
    const gl = new FakeGl2()
    createTexture(glOf(gl), source(), { flipY: true })
    expect(gl.pixelStores[0]).toEqual([gl.UNPACK_FLIP_Y_WEBGL, true])
  })

  it('throws when the driver cannot create a texture', () => {
    const gl = new FakeGl2()
    vi.spyOn(gl, 'createTexture').mockReturnValue(null as unknown as object)
    expect(() => createTexture(glOf(gl), source())).toThrowError('Unable to create texture')
  })
})

describe('createSolidTexture', () => {
  it('uploads one RGBA8 texel through the ArrayBufferView overload', () => {
    const gl = new FakeGl2()
    createSolidTexture(glOf(gl), [255, 128, 0, 255])
    const [call] = gl.texImageCalls
    expect(call?.slice(0, 8)).toEqual([
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
    ])
    expect(Array.from(call?.[8] as Uint8Array)).toEqual([255, 128, 0, 255])
  })

  it('honours a larger square size', () => {
    const gl = new FakeGl2()
    createSolidTexture(glOf(gl), [0, 0, 0, 0], 4)
    expect(gl.texImageCalls[0]?.[3]).toBe(4)
    expect(gl.texImageCalls[0]?.[4]).toBe(4)
  })
})

describe('createLutTexture', () => {
  it('uploads a 256x1 R8 strip and restores byte alignment afterwards', () => {
    const gl = new FakeGl2()
    const lut = new Uint8Array(256).fill(7)
    createLutTexture(glOf(gl), lut)
    const [call] = gl.texImageCalls
    expect(call?.slice(0, 8)).toEqual([
      gl.TEXTURE_2D,
      0,
      gl.R8,
      256,
      1,
      0,
      gl.RED,
      gl.UNSIGNED_BYTE,
    ])
    expect(call?.[8]).toBe(lut)
    expect(gl.pixelStores).toContainEqual([gl.UNPACK_ALIGNMENT, 1])
    expect(gl.pixelStores[gl.pixelStores.length - 1]).toEqual([gl.UNPACK_ALIGNMENT, 4])
  })
})

describe('createFieldTexture', () => {
  it('uploads the field at its own dimensions as R8', () => {
    const gl = new FakeGl2()
    const field = new Uint8Array(64 * 48)
    createFieldTexture(glOf(gl), field, 64, 48)
    const [call] = gl.texImageCalls
    expect(call?.slice(0, 8)).toEqual([
      gl.TEXTURE_2D,
      0,
      gl.R8,
      64,
      48,
      0,
      gl.RED,
      gl.UNSIGNED_BYTE,
    ])
    expect(gl.pixelStores[gl.pixelStores.length - 1]).toEqual([gl.UNPACK_ALIGNMENT, 4])
  })
})

describe('disposeTexture', () => {
  it('deletes a live texture and ignores null', () => {
    const gl = new FakeGl2()
    const texture = createTexture(glOf(gl), source())
    disposeTexture(glOf(gl), texture)
    disposeTexture(glOf(gl), null)
    expect(gl.deletedTextures).toEqual([texture])
  })
})
