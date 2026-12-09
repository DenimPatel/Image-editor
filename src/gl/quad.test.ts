import { describe, expect, it, vi } from 'vitest'
import { FakeGl2 } from './fakegl'
import { createQuad, drawQuad } from './quad'

const glOf = (gl: FakeGl2) => gl as unknown as WebGL2RenderingContext

describe('createQuad', () => {
  it('uploads one fullscreen triangle and binds nothing afterwards', () => {
    const gl = new FakeGl2()
    const vao = createQuad(glOf(gl))
    expect(vao).toBeDefined()
    expect(gl.bufferDataCalls).toHaveLength(1)
    const [target, data, usage] = gl.bufferDataCalls[0] ?? []
    expect(target).toBe(gl.ARRAY_BUFFER)
    expect(Array.from(data as Float32Array)).toEqual([-1, -1, 3, -1, -1, 3])
    expect(usage).toBe(gl.STATIC_DRAW)
    expect(gl.enabledAttribs).toEqual([0])
    expect(gl.attribPointers).toEqual([[0, 2, gl.FLOAT, false, 0, 0]])
    expect(gl.vaoBinds).toEqual([vao, null])
  })

  it('throws when no VAO can be created', () => {
    const gl = new FakeGl2()
    vi.spyOn(gl, 'createVertexArray').mockReturnValue(null as unknown as object)
    expect(() => createQuad(glOf(gl))).toThrowError('Unable to create VAO')
  })
})

describe('drawQuad', () => {
  it('binds the VAO, draws three vertices, and unbinds', () => {
    const gl = new FakeGl2()
    const vao = createQuad(glOf(gl))
    gl.vaoBinds.length = 0
    gl.draws.length = 0
    drawQuad(glOf(gl), vao)
    expect(gl.vaoBinds).toEqual([vao, null])
    expect(gl.draws).toHaveLength(1)
  })
})
