import { describe, expect, it, vi } from 'vitest'
import { FakeGl2 } from './fakegl'
import { FboPool, SingleChannelPool, resolveBufferFormat } from './framebuffer'
import { TEXTURE_SCRATCH_UNIT } from './texture'

const glOf = (gl: FakeGl2) => gl as unknown as WebGL2RenderingContext

describe('resolveBufferFormat', () => {
  it('is rgba16f only when half-float is available', () => {
    expect(resolveBufferFormat(true)).toBe('rgba16f')
    expect(resolveBufferFormat(false)).toBe('rgba8')
  })
})

describe('FboPool', () => {
  it('allocates an RGBA8 target by default, attached on the scratch unit and left bound to nothing', () => {
    const gl = new FakeGl2()
    const pool = new FboPool(glOf(gl))
    const fbo = pool.acquire(320, 240)
    expect(pool.internalFormat).toBe('rgba8')
    expect(fbo).toMatchObject({ width: 320, height: 240 })
    expect(gl.sizedUploads).toHaveLength(1)
    const upload = gl.sizedUploads[0] ?? []
    expect(upload.slice(0, 8)).toEqual([
      gl.TEXTURE_2D,
      0,
      gl.RGBA8,
      320,
      240,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
    ])
    expect(gl.framebufferAttachments).toHaveLength(1)
    expect(gl.framebufferAttachments[0]?.[3]).toBe(fbo.texture)
    expect(gl.activeTextures).toEqual([gl.TEXTURE0 + TEXTURE_SCRATCH_UNIT, gl.TEXTURE0])
  })

  it('allocates RGBA16F/HALF_FLOAT when half-float is on — the pairing a real driver enforces', () => {
    const gl = new FakeGl2()
    const pool = new FboPool(glOf(gl), { halfFloat: true })
    pool.acquire(64, 64)
    const upload = gl.sizedUploads[0] ?? []
    expect(upload[2]).toBe(gl.RGBA16F)
    expect(upload[7]).toBe(gl.HALF_FLOAT)
  })

  it('reuses a released target of the same size and creates a new one for a different size', () => {
    const gl = new FakeGl2()
    const pool = new FboPool(glOf(gl))
    const first = pool.acquire(100, 100)
    pool.release(first)
    // Same size: reused, no new allocation (the resize no-op).
    expect(pool.acquire(100, 100)).toBe(first)
    expect(gl.sizedUploads).toHaveLength(1)
    // Different size: a fresh target, sized uploads grow.
    pool.release(first)
    const other = pool.acquire(200, 50)
    expect(other).not.toBe(first)
    expect(gl.sizedUploads).toHaveLength(2)
    expect(gl.fboSizes).toEqual([
      [100, 100],
      [200, 50],
    ])
  })

  it('clear deletes only the targets back in the pool', () => {
    const gl = new FakeGl2()
    const pool = new FboPool(glOf(gl))
    const pooled = pool.acquire(64, 64)
    const outstanding = pool.acquire(32, 32)
    pool.release(pooled)
    pool.clear()
    expect(gl.deletedFramebuffers).toEqual([pooled.framebuffer])
    expect(gl.deletedTextures).toEqual([pooled.texture])
    pool.clear()
    expect(gl.deletedFramebuffers).toHaveLength(1)
    expect(outstanding.width).toBe(32)
  })

  it('throws when the driver cannot allocate', () => {
    const gl = new FakeGl2()
    vi.spyOn(gl, 'createFramebuffer').mockReturnValue(null as unknown as object)
    const pool = new FboPool(glOf(gl))
    expect(() => pool.acquire(8, 8)).toThrowError('Unable to allocate framebuffer')
  })
})

describe('SingleChannelPool', () => {
  it('allocates R8/RED targets and reuses them by size', () => {
    const gl = new FakeGl2()
    const pool = new SingleChannelPool(glOf(gl))
    const fbo = pool.acquire(48, 36)
    const upload = gl.sizedUploads[0] ?? []
    expect(upload.slice(0, 8)).toEqual([
      gl.TEXTURE_2D,
      0,
      gl.R8,
      48,
      36,
      0,
      gl.RED,
      gl.UNSIGNED_BYTE,
    ])
    pool.release(fbo)
    expect(pool.acquire(48, 36)).toBe(fbo)
    expect(gl.sizedUploads).toHaveLength(1)
  })

  it('clear deletes pooled mask targets', () => {
    const gl = new FakeGl2()
    const pool = new SingleChannelPool(glOf(gl))
    const fbo = pool.acquire(16, 16)
    pool.release(fbo)
    pool.clear()
    expect(gl.deletedFramebuffers).toEqual([fbo.framebuffer])
    expect(gl.deletedTextures).toEqual([fbo.texture])
  })
})
