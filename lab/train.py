"""A tiny MNIST CNN, from gradients to the artifact used by the website.

OPENBLAS_NUM_THREADS=1 python3 lab/train.py /path/to/mnist.npz
Python 3.12, numpy 2.3.5. Input: https://keras.io/api/datasets/mnist/
"""
from pathlib import Path
import base64
import hashlib
import json
import sys
import time
import numpy as np

SEED = 701
EPOCHS = 12
BATCH = 128
HERE = Path(__file__).parent
DIGEST = '731c5ac602752760c8e48fbffcf8c3b850d9dc2a2aedcf2cc48468fc17b673d1'


def he(n_in, n_out, rng):
    return (rng.standard_normal((n_in, n_out)) * (2/n_in)**.5).astype('f'), np.zeros(n_out, 'f')


def block(x, w, b, k):
    # NHWC -> patches packed in [dy, dx, input-channel] order
    n, h, _, c = x.shape
    m, d = h-k+1, len(b)
    patches = np.lib.stride_tricks.sliding_window_view(x, (k, k), (1, 2))
    cols = patches.transpose(0, 1, 2, 4, 5, 3).reshape(-1, k*k*c)
    z = (cols @ w + b).reshape(n, m//2, 2, m//2, 2, d)
    out = np.maximum(z.max(axis=(2, 4)), 0)

    def grad(delta, first=False):
        # For tied maxima in a pooling window, share the gradient equally.
        keep = (z == out[:,:,None,:,None,:]) & (z > 0)
        weights = keep.sum(axis=(2, 4), dtype='f')
        dz = (keep * (delta / np.maximum(weights, 1))[:,:,None,:,None,:]).reshape(-1,d)
        dx = None
        if not first:
            dx = np.zeros_like(x)
            spread = (dz @ w.T).reshape(n,m,m,k,k,c)
            for y in range(k):
                for x0 in range(k):
                    dx[:,y:y+m,x0:x0+m] += spread[:,:,:,y,x0]
        return dx, cols.T @ dz, dz.sum(0)
    return out, grad


def forward(x, weights):
    a, grad_a = block(x, *weights[:2], 3)
    b, grad_b = block(a, *weights[2:4], 4)
    flat = b.reshape(len(x), -1)
    z = flat @ weights[4] + weights[5]
    p = np.exp(z - z.max(1,keepdims=True))
    p /= p.sum(1,keepdims=True)

    def back(labels):
        dz = p.copy()
        dz[np.arange(len(p)), labels] -= 1
        dz /= len(p)
        da, dw2, db2 = grad_b((dz @ weights[4].T).reshape(b.shape))
        _, dw1, db1 = grad_a(da, first=True)
        return [dw1, db1, dw2, db2, flat.T @ dz, dz.sum(0)]
    return p, back


def predict(x, weights):
    return np.concatenate([forward(x[i:i+BATCH], weights)[0] for i in range(0,len(x),BATCH)])


def encode(a):
    return base64.b64encode(a.tobytes()).decode('ascii')


def fit(x, y, rng):
    w = [*he(9,8,rng), *he(128,16,rng), *he(400,10,rng)]
    m, v = [[np.zeros_like(p) for p in w] for _ in range(2)]
    epoch_loss, step = [], 0
    for epoch in range(EPOCHS):
        start = time.monotonic()
        schedule = rng.permutation(len(x))
        lr = .0003 + .0027 * (1 + np.cos(np.pi*epoch/(EPOCHS-1))) / 2
        loss = 0
        for i in range(0,len(x),BATCH):
            ids = schedule[i:i+BATCH]
            bx, by = x[ids], y[ids]
            # Translate by at most two pixels, padding with zeros instead of wrapping.
            shift_y, shift_x = rng.integers(-2,3,2) if rng.random()<.65 else (0,0)
            if shift_y or shift_x:
                tx, ty = 2+shift_x, 2+shift_y
                bx = np.pad(bx,((0,0),(2,2),(2,2),(0,0)))[:,ty:ty+28,tx:tx+28]
            p, grad = forward(bx,w)
            loss -= np.log(np.maximum(1e-12,p[np.arange(len(ids)),by])).sum().item()
            step += 1
            for j, g in enumerate(grad(by)):
                m[j] *= .9
                m[j] += .1*g
                v[j] *= .999
                v[j] += .001*g*g
                w[j] -= lr * (m[j]/(1-.9**step)) / (np.sqrt(v[j]/(1-.999**step))+1e-8)
        epoch_loss.append(round(loss/len(x),6))
        print(f'epoch {epoch+1}, training loss {epoch_loss[-1]}, {time.monotonic()-start:.1f}s', flush=True)
    return w, epoch_loss


def export(data, weights, loss):
    layers, restored = [], []
    for i in (0,2,4):
        w, b = weights[i:i+2]
        scale = float(abs(w).max())/127
        q = np.rint(w/scale).clip(-127,127).astype(np.int8)
        layers.append(dict(scale=scale, shape=w.shape, bias=b.tolist(), weights=encode(q)))
        restored.extend([q.astype('f')*scale, b])
    x, y = data['x_test'], data['y_test']
    inputs = x[...,None].astype('f')/255
    probs = predict(inputs, restored)
    preds = probs.argmax(1)
    mat = np.zeros((10,10),int)
    np.add.at(mat,(y,preds),1)
    # One correct example and one failure per label, plus an example
    # of every other observed confusion. No test sample is used for training.
    examples = []
    for label in range(10):
        for pred in range(10):
            if not mat[label,pred]:
                continue
            ids = np.flatnonzero((y==label)&(preds==pred))
            ix = int(ids[0])
            examples.append(dict(id=ix, label=label, pred=pred, pixels=encode(x[ix]),
                                 prob=round(float(probs[ix,pred]),7)))
    meta = dict(seed=SEED, parameters=sum(p.size for p in weights),
                training=len(data['x_train']), loss=loss, matrix=mat.tolist(),
                correct=int(mat.trace()), test=len(y), samples=len(examples))
    for name, obj in [('net',layers), ('report',meta), ('samples',examples)]:
        (HERE/(name+'.json')).write_text(json.dumps(obj,separators=(',',':'))+'\n')
    write_holdout(data, examples)
    print(meta,flush=True)


def write_holdout(data, examples):
    # Deterministic disjoint selection for a separate fine-tuning exercise.
    excluded = {row['id'] for row in examples}
    pool = [i for i in range(len(data["y_test"])) if i not in excluded]
    ids = np.random.default_rng(SEED).choice(pool, 200, replace=False).tolist()
    items = []
    for i in ids:
        # Store a zero run as a 0 byte followed by its length, up to 255.
        seq, run = [], 0
        for v in data['x_test'][i].ravel():
            if v == 0 and run < 255:
                run += 1
            else:
                if run:
                    seq.extend([0,run])
                run = int(v == 0)
                if v:
                    seq.append(int(v))
        if run:
            seq.extend([0,run])
        items.append([i, int(data['y_test'][i]), base64.b64encode(bytes(seq)).decode('ascii')])
    (HERE/'holdout.json').write_text(json.dumps(items,separators=(',',':'))+'\n')



if __name__ == '__main__':
    source = Path(sys.argv[1])
    if hashlib.sha256(source.read_bytes()).hexdigest() != DIGEST:
        raise ValueError('Expected the original Keras mnist.npz')
    data = np.load(source,allow_pickle=False)
    weights, loss = fit(data['x_train'][...,None].astype('f')/255, data['y_train'], np.random.default_rng(SEED))
    export(data, weights, loss)
