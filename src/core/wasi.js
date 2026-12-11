// WASI tối giản với hệ thống file trong bộ nhớ.
// Dùng chung cho Web Worker trên trang và cho script kiểm tra trên Node,
// để cả hai chạy chương trình C theo đúng một cách.

const E = { SUCCESS: 0, BADF: 8, EXIST: 20, INVAL: 28, ISDIR: 31, NOENT: 44, NOSYS: 52, NOTDIR: 54, NOTEMPTY: 55, NOSPC: 51 };
const FT = { UNKNOWN: 0, CHAR: 2, DIR: 3, FILE: 4 };
const OFLAGS = { CREAT: 1, DIRECTORY: 2, EXCL: 4, TRUNC: 8 };
const FDFLAGS_APPEND = 1;

export class ThoatChuongTrinh extends Error {
  constructor(ma) {
    super('exit ' + ma);
    this.ma = ma;
  }
}
export class QuaNhieuOutput extends Error {
  constructor() {
    super('Chương trình in ra quá nhiều (có thể do vòng lặp vô hạn).');
  }
}

const enc = new TextEncoder();
const dec = new TextDecoder();

function chuanHoaDuongDan(p) {
  const out = [];
  for (const phan of p.split('/')) {
    if (!phan || phan === '.') continue;
    if (phan === '..') out.pop();
    else out.push(phan);
  }
  return '/' + out.join('/');
}

/**
 * fs: Map đường dẫn tuyệt đối -> Uint8Array (file). Thư mục được suy ra từ đường dẫn file,
 * cộng thêm các thư mục tạo bằng mkdir (lưu trong this.thuMuc).
 */
export class Wasi {
  constructor({ args = ['a.out'], fs = new Map(), stdin = '', gioiHanOutput = 1 << 20 } = {}) {
    this.args = args;
    this.fs = fs;
    this.thuMuc = new Set(['/']);
    for (const p of fs.keys()) this._themThuMucCha(p);
    this.stdin = typeof stdin === 'string' ? enc.encode(stdin) : stdin;
    this.viTriStdin = 0;
    this.stdout = [];
    this.stderr = [];
    this.soByteRa = 0;
    this.gioiHanOutput = gioiHanOutput;
    this.fds = new Map();
    this.fds.set(0, { loai: 'stdin' });
    this.fds.set(1, { loai: 'stdout' });
    this.fds.set(2, { loai: 'stderr' });
    this.fds.set(3, { loai: 'dir', duongDan: '/', preopen: '/' });
    this.fdTiep = 4;
    this.memory = null;
  }

  _themThuMucCha(p) {
    const phan = p.split('/').filter(Boolean);
    let cur = '';
    for (let i = 0; i < phan.length - 1; i++) {
      cur += '/' + phan[i];
      this.thuMuc.add(cur);
    }
  }

  layStdout() {
    return dec.decode(concat(this.stdout));
  }
  layStderr() {
    return dec.decode(concat(this.stderr));
  }
  docFile(p) {
    const d = this.fs.get(chuanHoaDuongDan(p));
    return d ? dec.decode(d) : null;
  }

  get dv() {
    return new DataView(this.memory.buffer);
  }
  get u8() {
    return new Uint8Array(this.memory.buffer);
  }

  _chuoi(ptr, len) {
    return dec.decode(this.u8.slice(ptr, ptr + len));
  }

  _duongDan(dirfd, ptr, len) {
    const d = this.fds.get(dirfd);
    if (!d || d.loai !== 'dir') return null;
    const rel = this._chuoi(ptr, len);
    return chuanHoaDuongDan(rel.startsWith('/') ? rel : d.duongDan + '/' + rel);
  }

  _ghiRa(fd, bytes) {
    this.soByteRa += bytes.length;
    if (this.soByteRa > this.gioiHanOutput) throw new QuaNhieuOutput();
    (fd === 1 ? this.stdout : this.stderr).push(bytes.slice());
  }

  _filestat(ptr, loai, size) {
    const dv = this.dv;
    dv.setBigUint64(ptr, 0n, true); // dev
    dv.setBigUint64(ptr + 8, 0n, true); // ino
    dv.setUint8(ptr + 16, loai);
    dv.setBigUint64(ptr + 24, 1n, true); // nlink
    dv.setBigUint64(ptr + 32, BigInt(size), true);
    dv.setBigUint64(ptr + 40, 0n, true);
    dv.setBigUint64(ptr + 48, 0n, true);
    dv.setBigUint64(ptr + 56, 0n, true);
  }

  imports() {
    const self = this;
    const fns = {
      args_sizes_get(argcPtr, bufSizePtr) {
        const dv = self.dv;
        dv.setUint32(argcPtr, self.args.length, true);
        dv.setUint32(bufSizePtr, self.args.reduce((s, a) => s + enc.encode(a).length + 1, 0), true);
        return E.SUCCESS;
      },
      args_get(argvPtr, bufPtr) {
        const dv = self.dv;
        const u8 = self.u8;
        let p = bufPtr;
        self.args.forEach((a, i) => {
          dv.setUint32(argvPtr + i * 4, p, true);
          const b = enc.encode(a);
          u8.set(b, p);
          u8[p + b.length] = 0;
          p += b.length + 1;
        });
        return E.SUCCESS;
      },
      environ_sizes_get(cntPtr, sizePtr) {
        self.dv.setUint32(cntPtr, 0, true);
        self.dv.setUint32(sizePtr, 0, true);
        return E.SUCCESS;
      },
      environ_get() {
        return E.SUCCESS;
      },
      clock_time_get(id, precision, timePtr) {
        self.dv.setBigUint64(timePtr, BigInt(Math.round(Date.now() * 1e6)), true);
        return E.SUCCESS;
      },
      clock_res_get(id, resPtr) {
        self.dv.setBigUint64(resPtr, 1000n, true);
        return E.SUCCESS;
      },
      random_get(ptr, len) {
        // Số giả ngẫu nhiên cố định để mọi lần chạy giống nhau.
        const u8 = self.u8;
        let x = 12345;
        for (let i = 0; i < len; i++) {
          x = (x * 1103515245 + 12345) & 0x7fffffff;
          u8[ptr + i] = x & 0xff;
        }
        return E.SUCCESS;
      },
      proc_exit(code) {
        throw new ThoatChuongTrinh(code);
      },
      sched_yield() {
        return E.SUCCESS;
      },
      fd_prestat_get(fd, ptr) {
        const d = self.fds.get(fd);
        if (!d || !d.preopen) return E.BADF;
        self.dv.setUint8(ptr, 0);
        self.dv.setUint32(ptr + 4, enc.encode(d.preopen).length, true);
        return E.SUCCESS;
      },
      fd_prestat_dir_name(fd, ptr, len) {
        const d = self.fds.get(fd);
        if (!d || !d.preopen) return E.BADF;
        self.u8.set(enc.encode(d.preopen).slice(0, len), ptr);
        return E.SUCCESS;
      },
      fd_fdstat_get(fd, ptr) {
        const d = self.fds.get(fd);
        if (!d) return E.BADF;
        const dv = self.dv;
        const loai = d.loai === 'dir' ? FT.DIR : d.loai === 'file' ? FT.FILE : FT.CHAR;
        dv.setUint8(ptr, loai);
        dv.setUint16(ptr + 2, 0, true);
        dv.setBigUint64(ptr + 8, 0xffffffffffffffffn, true);
        dv.setBigUint64(ptr + 16, 0xffffffffffffffffn, true);
        return E.SUCCESS;
      },
      fd_fdstat_set_flags() {
        return E.SUCCESS;
      },
      fd_filestat_get(fd, ptr) {
        const d = self.fds.get(fd);
        if (!d) return E.BADF;
        if (d.loai === 'file') self._filestat(ptr, FT.FILE, self.fs.get(d.duongDan)?.length ?? 0);
        else if (d.loai === 'dir') self._filestat(ptr, FT.DIR, 0);
        else self._filestat(ptr, FT.CHAR, 0);
        return E.SUCCESS;
      },
      path_filestat_get(dirfd, flags, pathPtr, pathLen, ptr) {
        const p = self._duongDan(dirfd, pathPtr, pathLen);
        if (p == null) return E.BADF;
        if (self.fs.has(p)) self._filestat(ptr, FT.FILE, self.fs.get(p).length);
        else if (self.thuMuc.has(p)) self._filestat(ptr, FT.DIR, 0);
        else return E.NOENT;
        return E.SUCCESS;
      },
      path_open(dirfd, dirflags, pathPtr, pathLen, oflags, rightsBase, rightsInh, fdflags, fdPtr) {
        const p = self._duongDan(dirfd, pathPtr, pathLen);
        if (p == null) return E.BADF;
        if (self.thuMuc.has(p)) {
          const fd = self.fdTiep++;
          self.fds.set(fd, { loai: 'dir', duongDan: p });
          self.dv.setUint32(fdPtr, fd, true);
          return E.SUCCESS;
        }
        if (oflags & OFLAGS.DIRECTORY) return E.NOTDIR;
        const coSan = self.fs.has(p);
        if (!coSan) {
          if (!(oflags & OFLAGS.CREAT)) return E.NOENT;
          const cha = p.slice(0, p.lastIndexOf('/')) || '/';
          if (!self.thuMuc.has(cha)) return E.NOENT;
          self.fs.set(p, new Uint8Array(0));
        } else if (oflags & OFLAGS.EXCL && oflags & OFLAGS.CREAT) return E.EXIST;
        if (oflags & OFLAGS.TRUNC) self.fs.set(p, new Uint8Array(0));
        const fd = self.fdTiep++;
        self.fds.set(fd, { loai: 'file', duongDan: p, viTri: 0, append: !!(fdflags & FDFLAGS_APPEND) });
        self.dv.setUint32(fdPtr, fd, true);
        return E.SUCCESS;
      },
      path_unlink_file(dirfd, pathPtr, pathLen) {
        const p = self._duongDan(dirfd, pathPtr, pathLen);
        if (p == null) return E.BADF;
        if (!self.fs.has(p)) return E.NOENT;
        self.fs.delete(p);
        return E.SUCCESS;
      },
      path_create_directory(dirfd, pathPtr, pathLen) {
        const p = self._duongDan(dirfd, pathPtr, pathLen);
        if (p == null) return E.BADF;
        if (self.thuMuc.has(p) || self.fs.has(p)) return E.EXIST;
        self.thuMuc.add(p);
        return E.SUCCESS;
      },
      path_remove_directory(dirfd, pathPtr, pathLen) {
        const p = self._duongDan(dirfd, pathPtr, pathLen);
        if (p == null) return E.BADF;
        if (!self.thuMuc.has(p)) return E.NOENT;
        for (const k of self.fs.keys()) if (k.startsWith(p + '/')) return E.NOTEMPTY;
        self.thuMuc.delete(p);
        return E.SUCCESS;
      },
      path_rename(fd1, p1, l1, fd2, p2, l2) {
        const a = self._duongDan(fd1, p1, l1);
        const b = self._duongDan(fd2, p2, l2);
        if (a == null || b == null) return E.BADF;
        if (!self.fs.has(a)) return E.NOENT;
        self.fs.set(b, self.fs.get(a));
        self.fs.delete(a);
        return E.SUCCESS;
      },
      fd_close(fd) {
        if (!self.fds.has(fd)) return E.BADF;
        if (fd > 3) self.fds.delete(fd);
        return E.SUCCESS;
      },
      fd_sync() {
        return E.SUCCESS;
      },
      fd_read(fd, iovs, iovsLen, nreadPtr) {
        const d = self.fds.get(fd);
        if (!d) return E.BADF;
        const dv = self.dv;
        const u8 = self.u8;
        let tong = 0;
        let nguon;
        let viTri;
        if (d.loai === 'stdin') {
          nguon = self.stdin;
          viTri = self.viTriStdin;
        } else if (d.loai === 'file') {
          nguon = self.fs.get(d.duongDan) ?? new Uint8Array(0);
          viTri = d.viTri;
        } else return E.BADF;
        for (let i = 0; i < iovsLen; i++) {
          const buf = dv.getUint32(iovs + i * 8, true);
          const len = dv.getUint32(iovs + i * 8 + 4, true);
          const n = Math.max(0, Math.min(len, nguon.length - viTri));
          u8.set(nguon.subarray(viTri, viTri + n), buf);
          viTri += n;
          tong += n;
          if (n < len) break;
        }
        if (d.loai === 'stdin') self.viTriStdin = viTri;
        else d.viTri = viTri;
        dv.setUint32(nreadPtr, tong, true);
        return E.SUCCESS;
      },
      fd_write(fd, iovs, iovsLen, nwrittenPtr) {
        const d = self.fds.get(fd);
        if (!d) return E.BADF;
        const dv = self.dv;
        const u8 = self.u8;
        let tong = 0;
        const phan = [];
        for (let i = 0; i < iovsLen; i++) {
          const buf = dv.getUint32(iovs + i * 8, true);
          const len = dv.getUint32(iovs + i * 8 + 4, true);
          phan.push(u8.slice(buf, buf + len));
          tong += len;
        }
        const bytes = concat(phan);
        if (d.loai === 'stdout' || d.loai === 'stderr') self._ghiRa(fd === 2 ? 2 : 1, bytes);
        else if (d.loai === 'file') {
          const cu = self.fs.get(d.duongDan) ?? new Uint8Array(0);
          const viTri = d.append ? cu.length : d.viTri;
          const moi = new Uint8Array(Math.max(cu.length, viTri + bytes.length));
          moi.set(cu);
          moi.set(bytes, viTri);
          if (moi.length > self.gioiHanOutput) throw new QuaNhieuOutput();
          self.fs.set(d.duongDan, moi);
          d.viTri = viTri + bytes.length;
        } else return E.BADF;
        dv.setUint32(nwrittenPtr, tong, true);
        return E.SUCCESS;
      },
      fd_seek(fd, offset, whence, newOffsetPtr) {
        const d = self.fds.get(fd);
        if (!d) return E.BADF;
        if (d.loai !== 'file') return E.INVAL; // stdin/stdout không seek được
        const size = self.fs.get(d.duongDan)?.length ?? 0;
        const off = Number(offset);
        let moi = whence === 0 ? off : whence === 1 ? d.viTri + off : size + off;
        if (moi < 0) return E.INVAL;
        d.viTri = moi;
        self.dv.setBigUint64(newOffsetPtr, BigInt(moi), true);
        return E.SUCCESS;
      },
      fd_tell(fd, ptr) {
        const d = self.fds.get(fd);
        if (!d || d.loai !== 'file') return E.BADF;
        self.dv.setBigUint64(ptr, BigInt(d.viTri), true);
        return E.SUCCESS;
      },
      poll_oneoff() {
        return E.NOSYS;
      },
    };
    const wasi = new Proxy(fns, {
      get(t, k) {
        return t[k] ?? (() => E.NOSYS);
      },
    });
    return { wasi_snapshot_preview1: wasi, wasi_unstable: wasi };
  }

  /** Chạy module WASI. Trả về mã thoát. */
  chay(instance) {
    this.memory = instance.exports.memory;
    try {
      instance.exports._start();
      return 0;
    } catch (e) {
      if (e instanceof ThoatChuongTrinh) return e.ma;
      throw e;
    }
  }
}

function concat(arrs) {
  const n = arrs.reduce((s, a) => s + a.length, 0);
  const out = new Uint8Array(n);
  let p = 0;
  for (const a of arrs) {
    out.set(a, p);
    p += a.length;
  }
  return out;
}
