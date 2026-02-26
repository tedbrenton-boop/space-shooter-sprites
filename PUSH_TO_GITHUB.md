# Push this repo to GitHub (or GitLab)

The repo is set up with a remote named `origin` pointing to:
`https://github.com/USERNAME/space-shooter-sprites.git`

## Steps

1. **Create a GitHub account** (if you don’t have one): https://github.com/signup

2. **Create a new repository on GitHub**
   - Go to https://github.com/new
   - Repository name: `space-shooter-sprites` (or any name you like)
   - Leave it **empty** (no README, no .gitignore, no license)
   - Click "Create repository"

3. **Fix the remote URL** (replace `USERNAME` with your GitHub username):
   ```bash
   cd /home/suki/space-shooter-sprites
   git remote set-url origin https://github.com/USERNAME/space-shooter-sprites.git
   ```

4. **Push**
   ```bash
   git push -u origin main
   ```
   If GitHub asks for login, use a **Personal Access Token** as the password (Settings → Developer settings → Personal access tokens). HTTPS no longer accepts account passwords.

## GitLab instead of GitHub

Create a new project at https://gitlab.com/projects/new, then:

```bash
git remote set-url origin https://gitlab.com/USERNAME/space-shooter-sprites.git
git push -u origin main
```

## After the first push

Your code will be at:
- GitHub: `https://github.com/USERNAME/space-shooter-sprites`
- GitLab: `https://gitlab.com/USERNAME/space-shooter-sprites`

Then use `git push` and `git pull` as usual.
