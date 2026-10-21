import React from 'react';
import './PandaMascot.css';

export default function PandaMascot({ mode = 'idle' }) {
  return (
    <div className={`panda-stage panda-stage--${mode}`} aria-hidden="true">
      <div className="panda-ear panda-ear--l" />
      <div className="panda-ear panda-ear--r" />

      <div className="panda-face">
        <div className="panda-blush panda-blush--l" />
        <div className="panda-blush panda-blush--r" />
        <div className="panda-eye panda-eye--l">
          <span className="panda-eyeball" />
        </div>
        <div className="panda-eye panda-eye--r">
          <span className="panda-eyeball" />
        </div>
        <div className="panda-nose" />
        <div className="panda-mouth" />
      </div>

      <div className="panda-hand-clip">
        <div className="panda-hand panda-hand--l" />
        <div className="panda-hand panda-hand--r" />
      </div>

      <div className="panda-paw-clip">
        <div className="panda-paw panda-paw--l" />
        <div className="panda-paw panda-paw--r" />
      </div>
    </div>
  );
}
