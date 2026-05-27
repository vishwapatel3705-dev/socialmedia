document.querySelectorAll(".like-form").forEach((form) => {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const postId = form.dataset.postId;
    const button = form.querySelector("button");
    const likeCount = document.querySelector(`[data-like-count="${postId}"]`);

    button.disabled = true;

    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        form.submit();
        return;
      }

      const data = await response.json();

      if (likeCount) {
        likeCount.textContent = data.likesCount;
      }

      button.textContent = data.liked ? "Unlike" : "Like";
    } catch (err) {
      form.submit();
    } finally {
      button.disabled = false;
    }
  });
});

document.querySelectorAll(".save-form").forEach((form) => {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const postId = form.dataset.postId;
    const buttons = document.querySelectorAll(`.save-form[data-post-id="${postId}"] button`);

    buttons.forEach((button) => {
      button.disabled = true;
    });

    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        form.submit();
        return;
      }

      const data = await response.json();
      const label = data.saved ? "Unsave" : "Save";

      buttons.forEach((button) => {
        button.textContent = label;
      });
    } catch (err) {
      form.submit();
    } finally {
      buttons.forEach((button) => {
        button.disabled = false;
      });
    }
  });
});

document.querySelectorAll(".share-button").forEach((button) => {
  button.addEventListener("click", async () => {
    const shareUrl = `${window.location.origin}${button.dataset.sharePath}`;
    const originalText = button.textContent;

    try {
      await navigator.clipboard.writeText(shareUrl);
      button.textContent = "Copied";
    } catch (err) {
      window.prompt("Copy this link", shareUrl);
    }

    setTimeout(() => {
      button.textContent = originalText;
    }, 1600);
  });
});
