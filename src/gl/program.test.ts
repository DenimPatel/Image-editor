import { describe, expect, it, vi } from 'vitest'
import { FakeGl2 } from './fakegl'
import { ProgramCache, compileShader, createProgram } from './program'

const glOf = (gl: FakeGl2) => gl as unknown as WebGL2RenderingContext

const VERT = '#version 300 es\nvoid main() { gl_Position = vec4(0.0); }'
const FRAG = '#version 300 es\nuniform float uGain;\nvoid main() { gl_FragColor = vec4(uGain); }'

describe('compileShader', () => {
  it('returns the shader and hands it the source', () => {
    const gl = new FakeGl2()
    const shader = compileShader(glOf(gl), gl.VERTEX_SHADER, VERT, 'probe')
    expect(shader).toBeDefined()
    expect((shader as unknown as { source: string }).source).toBe(VERT)
    expect(gl.deletedShaders).toHaveLength(0)
  })

  it('throws with the info log and deletes the shader when compilation fails', () => {
    const gl = new FakeGl2()
    gl.shaderCompileOk = false
    gl.shaderInfoLogValue = 'syntax error at line 2'
    expect(() => compileShader(glOf(gl), gl.FRAGMENT_SHADER, FRAG, 'probe:frag')).toThrowError(
      'Shader compile failed (probe:frag): syntax error at line 2',
    )
    expect(gl.deletedShaders).toHaveLength(1)
  })

  it('falls back to "unknown" when the driver gives no info log', () => {
    const gl = new FakeGl2()
    gl.shaderCompileOk = false
    gl.shaderInfoLogValue = null
    expect(() => compileShader(glOf(gl), gl.VERTEX_SHADER, VERT, 'probe')).toThrowError(
      'Shader compile failed (probe): unknown',
    )
  })

  it('throws when the driver cannot create a shader at all', () => {
    const gl = new FakeGl2()
    vi.spyOn(gl, 'createShader').mockReturnValue(null as unknown as object)
    expect(() => compileShader(glOf(gl), gl.VERTEX_SHADER, VERT, 'probe')).toThrowError(
      'Unable to create shader: probe',
    )
  })
})

describe('createProgram', () => {
  it('links, deletes both shaders, and returns the program', () => {
    const gl = new FakeGl2()
    const program = createProgram(glOf(gl), VERT, FRAG, 'probe')
    expect(program).toBeDefined()
    expect(gl.programs).toHaveLength(1)
    expect(gl.programs[0]?.uniforms.has('uGain')).toBe(true)
    // Both shaders are released after linking — keeping them would leak one
    // shader object per program for the page's lifetime.
    expect(gl.deletedShaders).toHaveLength(2)
  })

  it('throws on link failure rather than returning an unusable program', () => {
    const gl = new FakeGl2()
    gl.programLinkOk = false
    gl.programInfoLogValue = 'varying mismatch'
    expect(() => createProgram(glOf(gl), VERT, FRAG, 'probe')).toThrowError(
      'Program link failed (probe): varying mismatch',
    )
    // The failed program is deleted, not cached or handed out.
    expect(gl.deletedPrograms).toHaveLength(1)
  })

  it('throws when a stage fails to compile, before any program exists', () => {
    const gl = new FakeGl2()
    gl.shaderCompileOk = false
    gl.shaderInfoLogValue = 'boom'
    expect(() => createProgram(glOf(gl), VERT, FRAG, 'probe')).toThrowError(
      'Shader compile failed (probe:vertex): boom',
    )
    expect(gl.programs).toHaveLength(0)
    expect(gl.deletedPrograms).toHaveLength(0)
  })
})

describe('ProgramCache', () => {
  it('creates once per key and returns the same program', () => {
    const gl = new FakeGl2()
    const cache = new ProgramCache(glOf(gl))
    const first = cache.get('probe', VERT, FRAG)
    const second = cache.get('probe', VERT, FRAG)
    expect(second).toBe(first)
    expect(gl.programs).toHaveLength(1)
  })

  it('creates anew for a different key', () => {
    const gl = new FakeGl2()
    const cache = new ProgramCache(glOf(gl))
    cache.get('a', VERT, FRAG)
    cache.get('b', VERT, FRAG)
    expect(gl.programs).toHaveLength(2)
  })

  it('dispose deletes every cached program exactly once and empties the cache', () => {
    const gl = new FakeGl2()
    const cache = new ProgramCache(glOf(gl))
    cache.get('a', VERT, FRAG)
    cache.get('b', VERT, FRAG)
    cache.dispose()
    expect(gl.deletedPrograms).toHaveLength(2)
    cache.dispose()
    expect(gl.deletedPrograms).toHaveLength(2)
    cache.get('a', VERT, FRAG)
    expect(gl.programs).toHaveLength(3)
  })

  it('forget drops the cache without deleting — the context-restore path', () => {
    const gl = new FakeGl2()
    const cache = new ProgramCache(glOf(gl))
    cache.get('a', VERT, FRAG)
    cache.forget()
    // Deleting a pre-loss program through the restored context raises
    // GL_INVALID_OPERATION on a real driver; forget must not call it.
    expect(gl.deletedPrograms).toHaveLength(0)
    cache.get('a', VERT, FRAG)
    expect(gl.programs).toHaveLength(2)
  })
})
