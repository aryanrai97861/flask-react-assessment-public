from modules.authentication.types import AccessTokenErrorCode
from tests.modules.comment.base_test_comment import BaseTestComment
from modules.comment.types import CommentErrorCode


class TestCommentApi(BaseTestComment):
    # CREATE COMMENT TESTS

    def test_create_comment_success(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        comment_data = {"content": self.DEFAULT_COMMENT_CONTENT}

        response = self.make_authenticated_request("POST", account.id, token, task.id, data=comment_data)

        assert response.status_code == 201
        self.assert_comment_response(
            response.json, task_id=task.id, account_id=account.id, content=self.DEFAULT_COMMENT_CONTENT
        )

    def test_create_comment_missing_content(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        comment_data = {}

        response = self.make_authenticated_request("POST", account.id, token, task.id, data=comment_data)

        self.assert_error_response(response, 400, CommentErrorCode.BAD_REQUEST)
        assert "Content is required" in response.json.get("message")

    def test_create_comment_empty_body(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        comment_data = None

        response = self.make_authenticated_request("POST", account.id, token, task.id, data=comment_data)

        self.assert_error_response(response, 400, CommentErrorCode.BAD_REQUEST)
        assert "Request body is required" in response.json.get("message")

    def test_create_comment_no_auth(self) -> None:
        account, _ = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        comment_data = {"content": self.DEFAULT_COMMENT_CONTENT}

        response = self.make_unauthenticated_request("POST", account.id, task.id, data=comment_data)

        self.assert_error_response(response, 401, AccessTokenErrorCode.AUTHORIZATION_HEADER_NOT_FOUND)

    def test_create_comment_invalid_token(self) -> None:
        account, _ = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        invalid_token = "invalid_token"
        comment_data = {"content": self.DEFAULT_COMMENT_CONTENT}

        response = self.make_authenticated_request("POST", account.id, invalid_token, task.id, data=comment_data)

        self.assert_error_response(response, 401, AccessTokenErrorCode.ACCESS_TOKEN_INVALID)

    # GET ALL COMMENTS TESTS

    def test_get_all_comments_empty(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)

        response = self.make_authenticated_request("GET", account.id, token, task.id)

        assert response.status_code == 200
        self.assert_pagination_response(response.json, expected_items_count=0, expected_total_count=0)

    def test_get_all_comments_with_comments(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        created_comments = self.create_multiple_test_comments(task.id, account.id, 3)

        response = self.make_authenticated_request("GET", account.id, token, task.id)

        assert response.status_code == 200
        self.assert_pagination_response(response.json, expected_items_count=3, expected_total_count=3)

        # Verify comments are sorted by created_at DESC
        response_comments = response.json.get("items")
        assert response_comments[0]["id"] == created_comments[2].id
        assert response_comments[1]["id"] == created_comments[1].id
        assert response_comments[2]["id"] == created_comments[0].id

    def test_get_all_comments_with_pagination(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        self.create_multiple_test_comments(task.id, account.id, 15)

        # Test first page
        response_page1 = self.make_authenticated_request("GET", account.id, token, task.id, query_params="page=1&size=10")
        assert response_page1.status_code == 200
        self.assert_pagination_response(
            response_page1.json, expected_items_count=10, expected_total_count=15, expected_page=1, expected_size=10
        )

        # Test second page
        response_page2 = self.make_authenticated_request("GET", account.id, token, task.id, query_params="page=2&size=10")
        assert response_page2.status_code == 200
        self.assert_pagination_response(
            response_page2.json, expected_items_count=5, expected_total_count=15, expected_page=2, expected_size=10
        )

    def test_get_all_comments_no_auth(self) -> None:
        account, _ = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)

        response = self.make_unauthenticated_request("GET", account.id, task.id)

        self.assert_error_response(response, 401, AccessTokenErrorCode.AUTHORIZATION_HEADER_NOT_FOUND)

    # GET SPECIFIC COMMENT TESTS

    def test_get_specific_comment_success(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        created_comment = self.create_test_comment(task_id=task.id, account_id=account.id)

        response = self.make_authenticated_request("GET", account.id, token, task.id, comment_id=created_comment.id)

        assert response.status_code == 200
        self.assert_comment_response(response.json, expected_comment=created_comment)

    def test_get_specific_comment_not_found(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        non_existent_comment_id = "507f1f77bcf86cd799439011"

        response = self.make_authenticated_request("GET", account.id, token, task.id, comment_id=non_existent_comment_id)

        self.assert_error_response(response, 404, CommentErrorCode.NOT_FOUND)

    def test_get_specific_comment_no_auth(self) -> None:
        account, _ = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        fake_comment_id = "507f1f77bcf86cd799439011"

        response = self.make_unauthenticated_request("GET", account.id, task.id, comment_id=fake_comment_id)

        self.assert_error_response(response, 401, AccessTokenErrorCode.AUTHORIZATION_HEADER_NOT_FOUND)

    # UPDATE COMMENT TESTS

    def test_update_comment_success(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        created_comment = self.create_test_comment(task_id=task.id, account_id=account.id)

        updated_content = "Updated comment content"
        update_data = {"content": updated_content}

        response = self.make_authenticated_request(
            "PATCH", account.id, token, task.id, comment_id=created_comment.id, data=update_data
        )

        assert response.status_code == 200
        self.assert_comment_response(response.json, content=updated_content)
        assert response.json.get("id") == created_comment.id

    def test_update_comment_missing_content(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        created_comment = self.create_test_comment(task_id=task.id, account_id=account.id)

        update_data = {}

        response = self.make_authenticated_request(
            "PATCH", account.id, token, task.id, comment_id=created_comment.id, data=update_data
        )

        self.assert_error_response(response, 400, CommentErrorCode.BAD_REQUEST)
        assert "Content is required" in response.json.get("message")

    def test_update_comment_empty_body(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        created_comment = self.create_test_comment(task_id=task.id, account_id=account.id)

        response = self.make_authenticated_request(
            "PATCH", account.id, token, task.id, comment_id=created_comment.id, data=None
        )

        self.assert_error_response(response, 400, CommentErrorCode.BAD_REQUEST)
        assert "Request body is required" in response.json.get("message")

    def test_update_comment_not_found(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        non_existent_comment_id = "507f1f77bcf86cd799439011"

        update_data = {"content": "Updated content"}

        response = self.make_authenticated_request(
            "PATCH", account.id, token, task.id, comment_id=non_existent_comment_id, data=update_data
        )

        self.assert_error_response(response, 404, CommentErrorCode.NOT_FOUND)

    def test_update_comment_no_auth(self) -> None:
        account, _ = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        fake_comment_id = "507f1f77bcf86cd799439011"

        update_data = {"content": "Updated content"}

        response = self.make_unauthenticated_request(
            "PATCH", account.id, task.id, comment_id=fake_comment_id, data=update_data
        )

        self.assert_error_response(response, 401, AccessTokenErrorCode.AUTHORIZATION_HEADER_NOT_FOUND)

    # DELETE COMMENT TESTS

    def test_delete_comment_success(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        created_comment = self.create_test_comment(task_id=task.id, account_id=account.id, content="Comment to delete")

        delete_response = self.make_authenticated_request(
            "DELETE", account.id, token, task.id, comment_id=created_comment.id
        )

        assert delete_response.status_code == 204
        assert delete_response.data == b""

        # Verify comment is deleted (soft delete)
        get_response = self.make_authenticated_request("GET", account.id, token, task.id, comment_id=created_comment.id)
        assert get_response.status_code == 404

    def test_delete_comment_not_found(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        non_existent_comment_id = "507f1f77bcf86cd799439011"

        response = self.make_authenticated_request(
            "DELETE", account.id, token, task.id, comment_id=non_existent_comment_id
        )

        self.assert_error_response(response, 404, CommentErrorCode.NOT_FOUND)

    def test_delete_comment_no_auth(self) -> None:
        account, _ = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        fake_comment_id = "507f1f77bcf86cd799439011"

        response = self.make_unauthenticated_request("DELETE", account.id, task.id, comment_id=fake_comment_id)

        self.assert_error_response(response, 401, AccessTokenErrorCode.AUTHORIZATION_HEADER_NOT_FOUND)

    # EDGE CASE TESTS

    def test_comments_isolated_by_task(self) -> None:
        """Comments should only be accessible for their specific task"""
        account, token = self.create_account_and_get_token()
        task1 = self.create_test_task(account_id=account.id, title="Task 1")
        task2 = self.create_test_task(account_id=account.id, title="Task 2")

        comment_task1 = self.create_test_comment(task_id=task1.id, account_id=account.id, content="Comment for Task 1")
        self.create_test_comment(task_id=task2.id, account_id=account.id, content="Comment for Task 2")

        # Get comments for task1 - should only see task1's comment
        response = self.make_authenticated_request("GET", account.id, token, task1.id)

        assert response.status_code == 200
        self.assert_pagination_response(response.json, expected_items_count=1, expected_total_count=1)
        assert response.json["items"][0]["id"] == comment_task1.id

    def test_pagination_invalid_page(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)

        response = self.make_authenticated_request("GET", account.id, token, task.id, query_params="page=0&size=10")

        self.assert_error_response(response, 400, CommentErrorCode.BAD_REQUEST)
        assert "Page must be greater than 0" in response.json.get("message")

    def test_pagination_invalid_size(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)

        response = self.make_authenticated_request("GET", account.id, token, task.id, query_params="page=1&size=0")

        self.assert_error_response(response, 400, CommentErrorCode.BAD_REQUEST)
        assert "Size must be greater than 0" in response.json.get("message")
